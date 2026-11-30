import axios from 'axios'
import toast from 'react-hot-toast'
import useOutbox from '@/hooks/useOutbox'
import { getErrorMessage, uploadApi } from '@/lib/api'
import { MESSAGE_TOO_LONG, toPreview } from '@/lib/chat'
import { t } from '@/lib/i18n'
import { compressImage } from '@/lib/compress'
import { fileKind, type MediaKind } from '@/lib/media'
import { sendMessage } from '@/lib/socket'
import type { FullMessageType, User } from '@/types/index'

/**
 * Sending messages with optimistic UI: the message appears in the chat straight away as "sending",
 * becomes a normal message when the server confirms it, or stays as "not sent" (retry / remove) if it fails.
 * Lives outside React so a send keeps running when the user switches chats.
 */

const controllers = new Map<string, AbortController>() // in-flight uploads, so they can be cancelled
const previews = new Map<string, string>() // temp id -> blob: URL of the local file being sent
const uploaded = new Map<string, string>() // temp id -> Cloudinary URL, so a retry doesn't upload the file twice

const compressed = new Set<string>() // temp ids whose photo was already compressed (don't re-encode on retry)

const store = () => useOutbox.getState()

const newTempId = () => `temp-${Date.now()}-${Math.random().toString(36).slice(2)}`

const failureMessage = (error: unknown, fallback: string) =>
    axios.isAxiosError(error) ? getErrorMessage(error, fallback) : error instanceof Error && error.message ? error.message : fallback

/** The local preview is no longer needed (the real message replaced it, or it was removed). */
function release(tempId: string) {
    const url = previews.get(tempId)
    previews.delete(tempId)
    uploaded.delete(tempId)
    compressed.delete(tempId)
    controllers.delete(tempId)
    // Give React a moment to swap in the real image before the local one disappears.
    if (url) setTimeout(() => URL.revokeObjectURL(url), 2000)
}

function base(conversationId: string, user: User, reply?: FullMessageType) {
    return {
        id: newTempId(),
        createdAt: new Date().toISOString(),
        editedAt: null,
        deletedAt: null,
        reactions: [],
        replyToId: reply?.id ?? null,
        replyTo: reply ? toPreview(reply) : null,
        seenIds: [],
        conversationId,
        senderId: user.id,
        sender: user,
    } satisfies Omit<FullMessageType, 'body' | 'image'>
}

// ---------- text ----------

async function runText(conversationId: string, tempId: string, body: string, replyToId?: string) {
    store().setMeta(tempId, { status: 'sending', error: undefined })
    try {
        const message = await sendMessage({ conversationId, body, replyToId })
        store().resolve(conversationId, tempId, message)
    } catch (error) {
        const tooLong = error instanceof Error && error.message === MESSAGE_TOO_LONG
        const text = tooLong ? t('chat.tooLong') : failureMessage(error, t('chat.messageFailed'))
        store().fail(tempId, text)
        if (tooLong) store().setMeta(tempId, { noRetry: true })
        toast.error(text)
    }
}

export function sendText(conversationId: string, user: User, body: string, reply?: FullMessageType) {
    const message: FullMessageType = { ...base(conversationId, user, reply), body, image: null }
    store().addPending(conversationId, message, { status: 'sending', progress: 0, kind: 'text' })
    void runText(conversationId, message.id, body, reply?.id)
}

// ---------- photo / video ----------

async function runMedia(conversationId: string, tempId: string, file: File, replyToId?: string) {
    const controller = new AbortController()
    controllers.set(tempId, controller)
    store().setMeta(tempId, { status: 'sending', progress: 0, error: undefined })
    try {
        const kind = fileKind(file)
        const isFile = kind === 'file'
        let url = uploaded.get(tempId)
        if (!url) {
            const opts = { signal: controller.signal, onProgress: (progress: number) => store().setMeta(tempId, { progress }) }
            if (isFile) url = (await uploadApi.media(file, opts)).url
            else {
                if (kind === 'image' && !compressed.has(tempId)) {
                    file = await compressImage(file)
                    compressed.add(tempId)
                    store().setMeta(tempId, { file }) // a retry reuses the smaller file
                }
                url = (await uploadApi.direct(file, kind === 'video' ? 'video' : 'image', opts)).url
            }
            uploaded.set(tempId, url)
        }
        store().setMeta(tempId, { progress: 100 })
        const message = await sendMessage({ conversationId, image: url, ...(isFile && { fileName: file.name, fileSize: file.size }), replyToId })
        store().resolve(conversationId, tempId, message)
        release(tempId)
    } catch (error) {
        if (controller.signal.aborted) return // cancelled by the user: discardOutgoing already cleaned up
        const kind = fileKind(file)
        const text = failureMessage(error, t(kind === 'file' ? 'chat.fileFailed' : kind === 'video' ? 'chat.videoFailed' : 'chat.imageFailed'))
        store().fail(tempId, text)
        toast.error(text)
    } finally {
        controllers.delete(tempId)
    }
}

export function sendMedia(conversationId: string, user: User, file: File, kind: MediaKind, reply?: FullMessageType) {
    const preview = URL.createObjectURL(file)
    const message: FullMessageType = { ...base(conversationId, user, reply), body: null, image: preview, ...(kind === 'file' && { fileName: file.name, fileSize: file.size }) }
    previews.set(message.id, preview)
    store().addPending(conversationId, message, { status: 'sending', progress: 0, kind, file })
    void runMedia(conversationId, message.id, file, reply?.id)
}

// ---------- retry / remove ----------

export function retryOutgoing(conversationId: string, tempId: string) {
    const message = store().pending[conversationId]?.find((m) => m.id === tempId)
    const meta = store().meta[tempId]
    if (!message || !meta || meta.status !== 'failed') return
    if (meta.kind === 'text') void runText(conversationId, tempId, message.body ?? '', message.replyToId ?? undefined)
    else if (meta.file) void runMedia(conversationId, tempId, meta.file, message.replyToId ?? undefined)
}

/** Cancels a running upload or removes a failed message from the chat. */
export function discardOutgoing(conversationId: string, tempId: string) {
    controllers.get(tempId)?.abort()
    store().remove(conversationId, tempId)
    release(tempId)
}

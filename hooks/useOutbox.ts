import { create } from 'zustand'
import type { FullMessageType } from '@/types/index'
import type { MediaKind } from '@/lib/media'

/** What the UI needs to know about a message that has not been confirmed by the server yet. */
export interface OutgoingMeta {
    status: 'sending' | 'failed'
    /** Upload progress 0-100 (media only). 100 means "uploaded, waiting for the server". */
    progress: number
    kind: 'text' | MediaKind
    /** Kept so a failed message can be retried. */
    file?: File
    /** Optional Cloudinary video transformation (crop / mute) preserved across retries. */
    transformation?: string
    error?: string
    /** The server rejected the content itself, so sending it again cannot work. */
    noRetry?: boolean
}

// Lets the message form show a message immediately (optimistic UI) and hand the
// server-confirmed message to the message list without waiting for the socket echo.
interface Props {
    pending: Record<string, FullMessageType[]>
    confirmed: Record<string, FullMessageType[]>
    /** Keyed by temp message id. Kept apart from `pending` so progress updates only re-render that one bubble. */
    meta: Record<string, OutgoingMeta | undefined>
    addPending: (conversationId: string, message: FullMessageType, meta: OutgoingMeta) => void
    setMeta: (tempId: string, patch: Partial<OutgoingMeta>) => void
    resolve: (conversationId: string, tempId: string, message: FullMessageType) => void
    /** Keep the message in the chat, marked "Not sent", so the user can retry or remove it. */
    fail: (tempId: string, error?: string) => void
    remove: (conversationId: string, tempId: string) => void
    // The real message arrived over the socket before the acknowledgement: drop its optimistic twin.
    dropMatching: (conversationId: string, message: FullMessageType) => void
}

const without = (list: FullMessageType[] | undefined, id: string) =>
    (list ?? []).filter((m) => m.id !== id)

const withoutMeta = (meta: Props['meta'], id: string) => {
    const { [id]: _removed, ...rest } = meta
    return rest
}

const useOutbox = create<Props>((set) => ({
    pending: {},
    confirmed: {},
    meta: {},
    addPending: (conversationId, message, meta) => set((s) => ({
        pending: { ...s.pending, [conversationId]: [...(s.pending[conversationId] ?? []), message] },
        meta: { ...s.meta, [message.id]: meta },
    })),
    setMeta: (tempId, patch) => set((s) => {
        const current = s.meta[tempId]
        return current ? { meta: { ...s.meta, [tempId]: { ...current, ...patch } } } : s
    }),
    resolve: (conversationId, tempId, message) => set((s) => ({
        pending: { ...s.pending, [conversationId]: without(s.pending[conversationId], tempId) },
        confirmed: { ...s.confirmed, [conversationId]: [...(s.confirmed[conversationId] ?? []), message] },
        meta: withoutMeta(s.meta, tempId),
    })),
    fail: (tempId, error) => set((s) => {
        const current = s.meta[tempId]
        return current ? { meta: { ...s.meta, [tempId]: { ...current, status: 'failed', error } } } : s
    }),
    remove: (conversationId, tempId) => set((s) => ({
        pending: { ...s.pending, [conversationId]: without(s.pending[conversationId], tempId) },
        meta: withoutMeta(s.meta, tempId),
    })),
    dropMatching: (conversationId, message) => set((s) => {
        const list = s.pending[conversationId] ?? []
        // Only a message that is still being sent can be the twin of this echo (a failed one is a different attempt).
        const index = list.findIndex((m) => s.meta[m.id]?.status === 'sending' && m.body === message.body && !!m.image === !!message.image)
        if (index === -1) return s
        return {
            pending: { ...s.pending, [conversationId]: list.filter((_, i) => i !== index) },
            meta: withoutMeta(s.meta, list[index].id),
        }
    }),
}))

export default useOutbox

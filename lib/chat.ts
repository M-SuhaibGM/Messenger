import type { FullConversationType, FullMessageType, ReplyPreview } from '@/types/index'
import type { Key } from '@/lib/i18n'
import { urlKind } from '@/lib/media'

/** Longest message body; the backend enforces the same limit and answers with MESSAGE_TOO_LONG. */
export const MAX_MESSAGE_LENGTH = 5000
export const MESSAGE_TOO_LONG = 'MESSAGE_TOO_LONG'

/** The quick reactions offered on every message. */
export const REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏'] as const

type Translate = (key: Key, vars?: Record<string, string | number>) => string

const KIND_LABEL = {
    image: (t: Translate) => `📷 ${t('chat.photo')}`,
    video: (t: Translate) => `🎥 ${t('chat.video')}`,
    file: (t: Translate) => `📄 ${t('chat.document')}`,
    audio: (t: Translate) => `🎤 ${t('chat.voice')}`,
}

/** One-line text for a (possibly quoted) message: its text, "📷 Photo", or "Message deleted". */
export const snippet = (m: { body: string | null; image: string | null; deletedAt: string | null }, t: Translate) =>
    m.deletedAt ? t('chat.deletedShort') : m.image ? (KIND_LABEL[urlKind(m.image)](t)) : (m.body ?? '')

/** What a reply stores about the message it quotes. */
export const toPreview = (m: FullMessageType): ReplyPreview => ({
    id: m.id,
    body: m.body,
    image: m.image,
    deletedAt: m.deletedAt,
    senderId: m.senderId,
})

/** Messages that are still being sent (optimistic copies) cannot be replied to, reacted to, edited or deleted yet. */
export const isTemp = (m: { id: string }) => m.id.startsWith('temp-')

/** A chat has something new for me when its newest message is from someone else and I have not seen it yet. */
export const isUnread = (conversation: FullConversationType, myId: string | undefined) => {
    const last = conversation.messages?.[conversation.messages.length - 1]
    return !!myId && !!last && last.senderId !== myId && !last.deletedAt && !(last.seenIds ?? []).includes(myId)
}

/** The reaction to show in the chat list: only when it is newer than the latest message (otherwise the message wins). */
export const visibleReaction = (conversation: FullConversationType) => {
    const reaction = conversation.lastReaction
    if (!reaction) return null
    const last = conversation.messages?.[conversation.messages.length - 1]
    return !last || new Date(reaction.at).getTime() > new Date(last.createdAt).getTime() ? reaction : null
}

import { create } from 'zustand'
import { FullMessageType } from '@/types/index'

// Lets the message form show a message immediately (optimistic UI) and hand the
// server-confirmed message to the message list without waiting for Pusher.
interface Props {
    pending: Record<string, FullMessageType[]>
    confirmed: Record<string, FullMessageType[]>
    addPending: (conversationId: string, message: FullMessageType) => void
    resolve: (conversationId: string, tempId: string, message: FullMessageType) => void
    fail: (conversationId: string, tempId: string) => void
    // The real message arrived over Pusher before the HTTP response: drop its optimistic twin.
    dropMatching: (conversationId: string, body: string | null) => void
}

const without = (list: FullMessageType[] | undefined, id: string) =>
    (list ?? []).filter((m) => m.id !== id)

const useOutbox = create<Props>((set) => ({
    pending: {},
    confirmed: {},
    addPending: (conversationId, message) => set((s) => ({
        pending: { ...s.pending, [conversationId]: [...(s.pending[conversationId] ?? []), message] }
    })),
    resolve: (conversationId, tempId, message) => set((s) => ({
        pending: { ...s.pending, [conversationId]: without(s.pending[conversationId], tempId) },
        confirmed: { ...s.confirmed, [conversationId]: [...(s.confirmed[conversationId] ?? []), message] }
    })),
    fail: (conversationId, tempId) => set((s) => ({
        pending: { ...s.pending, [conversationId]: without(s.pending[conversationId], tempId) }
    })),
    dropMatching: (conversationId, body) => set((s) => {
        const list = s.pending[conversationId] ?? []
        const index = list.findIndex((m) => m.body === body)
        if (index === -1) return s
        return { pending: { ...s.pending, [conversationId]: list.filter((_, i) => i !== index) } }
    }),
}))

export default useOutbox

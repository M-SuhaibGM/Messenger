import { create } from 'zustand'
import type { FullMessageType } from '@/types/index'

/** What the message box is doing besides sending a plain message: replying to a message or editing one of mine. */
export type ComposerTarget = { mode: 'reply' | 'edit'; message: FullMessageType }

interface State {
    targets: Record<string, ComposerTarget | undefined>
    setTarget: (conversationId: string, target: ComposerTarget | undefined) => void
}

/** Per conversation, so switching chats keeps (or drops) the right reply bar. Shared by the message list and the form. */
const useComposer = create<State>((set) => ({
    targets: {},
    setTarget: (conversationId, target) => set((s) => ({ targets: { ...s.targets, [conversationId]: target } })),
}))

export default useComposer

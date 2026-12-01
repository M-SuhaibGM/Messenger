import { create } from 'zustand'

/** The group drawer's search asks the open chat to scroll to a message: it sets `target`, the message list jumps and clears it. */
const useJump = create<{ target: string | null; jumpTo: (id: string | null) => void }>((set) => ({
    target: null,
    jumpTo: (target) => set({ target }),
}))

export default useJump

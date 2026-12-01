"use client"
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import useConversation from "@/hooks/useConversation"
import { getSocket } from "@/lib/socket"
import { useAuth } from "@/context/AuthContext"
import { isUnread } from "@/lib/chat"
import type { FullConversationType, FullMessageType, GroupUpdate, ReactionActivity } from "@/types/index"

interface ConversationsContextValue {
    /** One-to-one chats, newest activity first. */
    chats: FullConversationType[]
    /** Group chats, newest activity first. */
    groups: FullConversationType[]
    /** How many one-to-one chats have a message I have not seen (shown on the Chats icon). */
    unreadChats: number
    /** How many groups have a message I have not seen (shown on the Groups icon). */
    unreadGroups: number
    /** Put a conversation at the top right away (ignored if it is already there). */
    addConversation: (conversation: FullConversationType) => void
}

const ConversationsContext = createContext<ConversationsContextValue | null>(null)

export const useConversations = () => {
    const ctx = useContext(ConversationsContext)
    if (!ctx) throw new Error("useConversations must be used inside <ConversationsProvider>")
    return ctx
}

/** Keeps every conversation (chats and groups) live through socket events, so both lists share one source. */
export const ConversationsProvider = ({ initialItems, children }: { initialItems: FullConversationType[]; children: ReactNode }) => {
    const [items, setItems] = useState(initialItems)
    const router = useRouter()
    const { conversationId } = useConversation()
    const { user } = useAuth()

    // The socket handlers need the latest list without re-subscribing on every change.
    const itemsRef = useRef(items)
    useEffect(() => {
        itemsRef.current = items
    }, [items])

    const addConversation = useCallback((conversation: FullConversationType) => {
        setItems((current) => (current.some((c) => c.id === conversation.id) ? current : [conversation, ...current]))
    }, [])

    useEffect(() => {
        const socket = getSocket()
        if (!socket) return

        const newHandler = (conversation: FullConversationType) => addConversation(conversation)
        // New message: show it as the preview and move that conversation to the top.
        const messageHandler = (message: FullMessageType) => {
            setItems((current) => {
                const index = current.findIndex((c) => c.id === message.conversationId)
                if (index === -1) return current
                const updated = { ...current[index], messages: [message], lastMessageAt: message.createdAt }
                return [updated, ...current.filter((_, i) => i !== index)]
            })
        }
        // A message changed (edited, reacted, deleted): refresh the preview if it is the one being shown.
        const updateHandler = (message: FullMessageType) => {
            setItems((current) => current.map((c) =>
                c.id === message.conversationId && c.messages[c.messages.length - 1]?.id === message.id
                    ? { ...c, messages: [message] }
                    : c
            ))
        }
        // Someone saw the newest message: update the preview's seenIds (drives the unread badge).
        const seenHandler = ({ conversationId: id, messageId, userId }: { conversationId: string; messageId: string; userId: string }) => {
            setItems((current) => current.map((c) => {
                const last = c.messages[c.messages.length - 1]
                return c.id === id && last?.id === messageId && !last.seenIds.includes(userId)
                    ? { ...c, messages: [{ ...last, seenIds: [...last.seenIds, userId] }] }
                    : c
            }))
        }
        // Someone reacted (or removed their reaction): show it in that chat's preview and move the chat up.
        const reactionHandler = (payload: { conversationId: string; lastReaction: ReactionActivity | null; lastMessageAt?: string }) => {
            setItems((current) => {
                const index = current.findIndex((c) => c.id === payload.conversationId)
                if (index === -1) return current
                const updated = { ...current[index], lastReaction: payload.lastReaction, ...(payload.lastMessageAt && { lastMessageAt: payload.lastMessageAt }) }
                return payload.lastReaction ? [updated, ...current.filter((_, i) => i !== index)] : current.map((c, i) => (i === index ? updated : c))
            })
        }
        const removeHandler = ({ id }: { id: string }) => {
            const removed = itemsRef.current.find((c) => c.id === id)
            setItems((current) => current.filter((c) => c.id !== id))
            if (conversationId === id) {
                router.push(removed?.isGroup ? "/groups" : "/conversations")
            }
        }
        // Chat cleared: no messages, no reaction preview.
        const clearHandler = ({ id }: { id: string }) => {
            setItems((current) => current.map((c) => (c.id === id ? { ...c, messages: [], lastReaction: null } : c)))
        }
        // A group changed (name, photo, description, members): merge it into the stored conversation.
        const groupHandler = ({ id, ...changes }: GroupUpdate) => {
            setItems((current) => current.map((c) => (c.id === id ? { ...c, ...changes } : c)))
        }
        socket.on("conversation:new", newHandler)
        socket.on("conversation:update", groupHandler)
        socket.on("message:new", messageHandler)
        socket.on("message:update", updateHandler)
        socket.on("message:seen", seenHandler)
        socket.on("conversation:remove", removeHandler)
        socket.on("conversation:reaction", reactionHandler)
        socket.on("conversation:clear", clearHandler)

        return () => {
            socket.off("conversation:new", newHandler)
            socket.off("conversation:update", groupHandler)
            socket.off("message:new", messageHandler)
            socket.off("message:update", updateHandler)
            socket.off("message:seen", seenHandler)
            socket.off("conversation:remove", removeHandler)
            socket.off("conversation:reaction", reactionHandler)
            socket.off("conversation:clear", clearHandler)
        }
    }, [addConversation, conversationId, router])

    const myId = user?.id
    const value = useMemo(() => {
        const chats = items.filter((c) => !c.isGroup)
        const groups = items.filter((c) => c.isGroup)
        return {
            chats,
            groups,
            unreadChats: chats.filter((c) => isUnread(c, myId)).length,
            unreadGroups: groups.filter((c) => isUnread(c, myId)).length,
            addConversation,
        }
    }, [items, addConversation, myId])

    return <ConversationsContext.Provider value={value}>{children}</ConversationsContext.Provider>
}

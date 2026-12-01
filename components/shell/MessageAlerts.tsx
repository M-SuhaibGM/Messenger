"use client"
import { useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/context/AuthContext"
import { useConversations } from "@/context/ConversationsContext"
import useConversation from "@/hooks/useConversation"
import { getPrefs } from "@/lib/prefs"
import { t } from "@/lib/i18n"
import { getSocket } from "@/lib/socket"
import { urlKind } from "@/lib/media"
import { getPermission, hasActivePush, refreshPushState, showNotification, syncPushSubscription } from "@/lib/notifications"
import { playTone, unlockAudio } from "@/lib/sound"
import type { FullMessageType } from "@/types/index"

/**
 * Renders nothing. While the app is open it reacts to incoming messages:
 *  - plays the chosen sound (unless you are looking at that very chat)
 *  - shows a system notification when the tab is in the background and Web Push is not doing it already
 * It also re-registers this browser for push after sign-in and opens the chat when a notification is clicked.
 */
const MessageAlerts = () => {
    const { user } = useAuth()
    const { chats, groups } = useConversations()
    const { conversationId } = useConversation()
    const router = useRouter()

    // Handlers read the latest values from refs so the socket listener is attached only once.
    const listRef = useRef([...chats, ...groups])
    const openRef = useRef(conversationId)
    const meRef = useRef(user?.id)
    useEffect(() => {
        listRef.current = [...chats, ...groups]
        openRef.current = conversationId
        meRef.current = user?.id
    }, [chats, groups, conversationId, user?.id])

    // Browsers allow sound only after the first tap/click on the page.
    useEffect(() => {
        window.addEventListener("pointerdown", unlockAudio, { once: true })
        window.addEventListener("keydown", unlockAudio, { once: true })
        return () => {
            window.removeEventListener("pointerdown", unlockAudio)
            window.removeEventListener("keydown", unlockAudio)
        }
    }, [])

    // Signed in again (maybe as someone else) on a device that has notifications on: point the push at this account.
    useEffect(() => {
        const prefs = getPrefs()
        if (prefs.notify && getPermission() === "granted") void syncPushSubscription(prefs.preview)
        else void refreshPushState()
    }, [user?.id])

    // A notification was clicked while the app was already open.
    useEffect(() => {
        if (!("serviceWorker" in navigator)) return
        const onMessage = (e: MessageEvent) => {
            if (e.data?.type !== "open-chat" || typeof e.data.url !== "string") return
            const url = new URL(e.data.url, window.location.origin)
            if (url.origin === window.location.origin) router.push(url.pathname)
        }
        navigator.serviceWorker.addEventListener("message", onMessage)
        return () => navigator.serviceWorker.removeEventListener("message", onMessage)
    }, [router])

    useEffect(() => {
        const socket = getSocket()
        if (!socket) return

        const onMessage = (message: FullMessageType) => {
            if (message.senderId === meRef.current) return

            const prefs = getPrefs()
            const watching = document.visibilityState === "visible" && document.hasFocus() && openRef.current === message.conversationId

            if (prefs.sound && !watching) playTone(prefs.tone, prefs.volume)

            // Hidden tab: the service worker already shows it when Web Push is active; otherwise do it here.
            if (!prefs.notify || document.visibilityState === "visible" || hasActivePush() || getPermission() !== "granted") return

            const conversation = listRef.current.find((c) => c.id === message.conversationId)
            const sender = message.sender?.name || t("notify.someone")
            const group = !!conversation?.isGroup
            const text = message.body?.trim() || (message.image && urlKind(message.image) === "audio" ? t("notify.voice") : t("notify.photo"))
            void showNotification(
                group ? conversation?.name || t("notify.group") : sender,
                prefs.preview ? (group ? `${sender}: ${text}` : text) : t("notify.newMessage"),
                `/${group ? "groups" : "conversations"}/${message.conversationId}`,
                `conv-${message.conversationId}`,
            )
        }

        socket.on("message:new", onMessage)
        return () => {
            socket.off("message:new", onMessage)
        }
    }, [])

    return null
}

export default MessageAlerts

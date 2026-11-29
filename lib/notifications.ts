import { pushApi } from "./api"

/**
 * Browser notifications for new messages.
 *
 *  - While the app is open in a hidden tab: shown by the page itself (see MessageAlerts).
 *  - While the app is closed: Web Push. The backend sends a push, the service worker (/sw.js) shows it,
 *    on desktop and on phones (on iPhone/iPad the site must first be added to the Home Screen).
 */

export type NotifySupport = "ok" | "unsupported" | "insecure"

export const notifySupport = (): NotifySupport => {
    if (typeof window === "undefined" || !("Notification" in window) || !("serviceWorker" in navigator)) return "unsupported"
    if (!window.isSecureContext) return "insecure"
    return "ok"
}

export const getPermission = (): NotificationPermission => (typeof Notification === "undefined" ? "denied" : Notification.permission)

const base64ToBytes = (b64: string) => {
    const padded = (b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/")
    const raw = atob(padded)
    return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

/** Registers the service worker (idempotent) and waits until it is active. */
export const getRegistration = async () => {
    await navigator.serviceWorker.register("/sw.js", { scope: "/" })
    return navigator.serviceWorker.ready
}

/** True when this browser has a live push subscription (so the service worker will show notifications while closed). */
let pushActive = false
export const hasActivePush = () => pushActive

export const refreshPushState = async () => {
    try {
        if (notifySupport() !== "ok" || !("PushManager" in window)) return (pushActive = false)
        const reg = await navigator.serviceWorker.getRegistration("/")
        pushActive = !!(await reg?.pushManager.getSubscription())
    } catch {
        pushActive = false
    }
    return pushActive
}

export type EnableResult = "push" | "local" | "denied" | "unsupported"

/**
 * Asks for permission (must be called from a click) and subscribes this browser to push.
 * "local" = permission granted but push is not available (server without keys / browser without push):
 * notifications then only appear while the app is open in a tab.
 */
export const enableNotifications = async (preview: boolean): Promise<EnableResult> => {
    if (notifySupport() !== "ok") return "unsupported"
    const permission = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission
    if (permission !== "granted") return "denied"
    return (await syncPushSubscription(preview)) ? "push" : "local"
}

/** Makes sure this browser is subscribed and the server knows it (also moves it to the signed-in account). */
export const syncPushSubscription = async (preview: boolean) => {
    try {
        if (notifySupport() !== "ok" || !("PushManager" in window) || Notification.permission !== "granted") return false
        const { enabled, publicKey } = await pushApi.key()
        if (!enabled || !publicKey) return false

        const reg = await getRegistration()
        const sub =
            (await reg.pushManager.getSubscription()) ??
            (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64ToBytes(publicKey) }))

        const json = sub.toJSON()
        if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) return false
        await pushApi.subscribe({ endpoint: json.endpoint, keys: { p256dh: json.keys.p256dh, auth: json.keys.auth }, preview })
        pushActive = true
        return true
    } catch (err) {
        console.warn("Push subscription failed", err)
        pushActive = false
        return false
    }
}

/** Turns push off for this browser (server row and browser subscription). */
export const disableNotifications = async () => {
    try {
        const reg = await navigator.serviceWorker.getRegistration("/")
        const sub = await reg?.pushManager.getSubscription()
        if (sub) {
            await pushApi.unsubscribe(sub.endpoint).catch(() => undefined)
            await sub.unsubscribe()
        }
    } catch {
        /* nothing to undo */
    }
    pushActive = false
}

/** On sign-out: stop this browser receiving the account's messages, but keep the browser subscription for the next login. */
export const forgetPushOnServer = async () => {
    const run = async () => {
        const reg = await navigator.serviceWorker?.getRegistration("/")
        const sub = await reg?.pushManager.getSubscription()
        if (sub) await pushApi.unsubscribe(sub.endpoint)
    }
    // Best effort, and never hold up signing out for long.
    await Promise.race([run().catch(() => undefined), new Promise((resolve) => setTimeout(resolve, 3000))])
}

/** Shows a notification from the page (works on desktop and on Android, where `new Notification` is not allowed). */
export const showNotification = async (title: string, body: string, url: string, tag: string) => {
    if (notifySupport() !== "ok" || Notification.permission !== "granted") return
    try {
        const reg = await getRegistration()
        await reg.showNotification(title, { body, tag, icon: "/icon.png", badge: "/icon.png", data: { url } })
    } catch (err) {
        console.warn("Could not show notification", err)
    }
}

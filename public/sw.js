/* Service worker: shows Web Push notifications while the site is closed, and opens the chat when one is clicked. */

self.addEventListener("install", () => self.skipWaiting())
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()))

self.addEventListener("push", (event) => {
    let data = {}
    try {
        data = event.data ? event.data.json() : {}
    } catch (e) {
        /* not JSON: fall back to the defaults below */
    }

    event.waitUntil(
        (async () => {
            // The app is open and on screen: it plays its own sound, so skip the pop-up.
            const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true })
            if (windows.some((w) => w.visibilityState === "visible")) return

            await self.registration.showNotification(data.title || "Messenger", {
                body: data.body || "New message",
                tag: data.tag || "message",
                renotify: true,
                icon: "/icon.png",
                badge: "/icon.png",
                data: { url: data.url || "/conversations" },
            })
        })(),
    )
})

self.addEventListener("notificationclick", (event) => {
    event.notification.close()
    const target = new URL((event.notification.data && event.notification.data.url) || "/conversations", self.location.origin).href

    event.waitUntil(
        (async () => {
            const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true })
            for (const w of windows) {
                if (new URL(w.url).origin === self.location.origin) {
                    await w.focus()
                    // Same-origin window already open: let the app open the chat itself (no page reload).
                    w.postMessage({ type: "open-chat", url: target })
                    return
                }
            }
            await self.clients.openWindow(target)
        })(),
    )
})

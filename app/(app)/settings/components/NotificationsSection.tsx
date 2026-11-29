"use client"
import { useEffect, useState } from "react"
import toast from "react-hot-toast"
import { Bell, BellOff, Play } from "lucide-react"
import useT from "@/hooks/useT"
import usePrefs from "@/hooks/usePrefs"
import { setPrefs, TONES, type Tone } from "@/lib/prefs"
import {
    disableNotifications,
    enableNotifications,
    getPermission,
    hasActivePush,
    notifySupport,
    refreshPushState,
    showNotification,
    syncPushSubscription,
} from "@/lib/notifications"
import { playTone, unlockAudio } from "@/lib/sound"
import { cn } from "@/lib/utils"
import type { Key } from "@/lib/i18n"

const Switch = ({ checked, onChange, label, disabled }: { checked: boolean; onChange: (next: boolean) => void; label: string; disabled?: boolean }) => (
    <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
            "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-50",
            checked ? "bg-sky-600" : "bg-gray-300",
        )}
    >
        <span className={cn("inline-block h-5 w-5 rounded-full bg-white shadow transition-transform", checked ? "translate-x-[22px] rtl:-translate-x-[22px]" : "translate-x-0.5 rtl:-translate-x-0.5")} />
    </button>
)

const Row = ({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) => (
    <div className="flex items-start justify-between gap-4 py-4">
        <div className="min-w-0">
            <p className="text-sm font-medium text-gray-900">{title}</p>
            <p className="mt-0.5 text-xs text-gray-500">{hint}</p>
        </div>
        {children}
    </div>
)

const NotificationsSection = () => {
    const t = useT()
    const prefs = usePrefs()
    const [busy, setBusy] = useState(false)
    // Read from the browser after mount (it does not exist while rendering on the server).
    const [support, setSupport] = useState<ReturnType<typeof notifySupport>>("ok")
    const [permission, setPermission] = useState<NotificationPermission>("default")
    const [push, setPush] = useState(false)

    useEffect(() => {
        setSupport(notifySupport())
        setPermission(getPermission())
        void refreshPushState().then(setPush)
    }, [])

    const blocked = support === "ok" && permission === "denied"
    const on = prefs.notify && permission === "granted"

    const status: Key | null =
        support === "unsupported" ? "notify.status.unsupported"
        : support === "insecure" ? "notify.status.insecure"
        : blocked ? "notify.status.denied"
        : on ? (push ? "notify.status.push" : "notify.status.local")
        : null

    const toggle = async (next: boolean) => {
        unlockAudio()
        setBusy(true)
        try {
            if (!next) {
                await disableNotifications()
                setPrefs({ notify: false })
                setPush(false)
                toast.success(t("notify.off"))
                return
            }
            const result = await enableNotifications(prefs.preview)
            setPermission(getPermission())
            if (result === "push" || result === "local") {
                setPrefs({ notify: true })
                setPush(result === "push")
                toast.success(t("notify.on"))
            } else {
                setPrefs({ notify: false })
            }
        } finally {
            setBusy(false)
        }
    }

    const changePreview = (next: boolean) => {
        setPrefs({ preview: next })
        // The server builds the text of background notifications, so it needs to know.
        if (on && hasActivePush()) void syncPushSubscription(next)
    }

    const preview = (tone: Tone) => {
        unlockAudio()
        playTone(tone, prefs.volume)
    }

    const test = async () => {
        if (!on) return toast.error(t("notify.test.needsOn"))
        if (prefs.sound) preview(prefs.tone)
        await showNotification(t("notify.test.title"), t("notify.test.body"), "/settings", "test")
    }

    return (
        <section id="notifications" className="scroll-mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">{t("settings.notify.title")}</h2>
            <p className="text-sm text-gray-500">{t("settings.notify.desc")}</p>

            <div className="mt-4 divide-y divide-gray-200">
                <div className="flex items-start justify-between gap-4 pb-4">
                    <div className="flex min-w-0 items-start gap-3">
                        <span className={cn("mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full", on ? "bg-sky-100 text-sky-700" : "bg-gray-100 text-gray-500")}>
                            {on ? <Bell className="h-4 w-4" aria-hidden /> : <BellOff className="h-4 w-4" aria-hidden />}
                        </span>
                        <div className="min-w-0">
                            <p className="text-sm font-medium text-gray-900">{t("notify.enable.title")}</p>
                            <p className="mt-0.5 text-xs text-gray-500">{t("notify.enable.hint")}</p>
                            {status && (
                                <p role="status" className={cn("mt-2 text-xs", blocked || support !== "ok" ? "text-amber-700" : "text-green-700")}>
                                    {t(status)}
                                </p>
                            )}
                        </div>
                    </div>
                    <Switch checked={on} onChange={toggle} label={t("notify.enable.title")} disabled={busy || support !== "ok" || blocked} />
                </div>

                <Row title={t("notify.preview.title")} hint={t("notify.preview.hint")}>
                    <Switch checked={prefs.preview} onChange={changePreview} label={t("notify.preview.title")} />
                </Row>

                <Row title={t("notify.sound.title")} hint={t("notify.sound.hint")}>
                    <Switch checked={prefs.sound} onChange={(next) => setPrefs({ sound: next })} label={t("notify.sound.title")} />
                </Row>
            </div>

            {prefs.sound && (
                <div className="mt-2 space-y-5 rounded-xl border border-gray-200 p-4">
                    <div>
                        <p className="text-sm font-medium text-gray-900">{t("notify.tone")}</p>
                        <div role="radiogroup" aria-label={t("notify.tone")} className="mt-3 grid grid-cols-3 gap-2">
                            {TONES.map((tone) => {
                                const selected = prefs.tone === tone
                                const name = t(`notify.tone.${tone}` as Key)
                                return (
                                    <button
                                        key={tone}
                                        type="button"
                                        role="radio"
                                        aria-checked={selected}
                                        onClick={() => {
                                            setPrefs({ tone })
                                            preview(tone)
                                        }}
                                        className={cn(
                                            "flex items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-2 text-sm font-semibold text-gray-900 transition hover:bg-gray-50",
                                            selected ? "border-sky-600 bg-sky-50/50" : "border-gray-200",
                                        )}
                                    >
                                        <Play className="h-3.5 w-3.5 rtl-flip" aria-hidden />
                                        <span className="sr-only">{t("notify.play", { name })}</span>
                                        <span aria-hidden>{name}</span>
                                    </button>
                                )
                            })}
                        </div>
                    </div>

                    <div>
                        <label htmlFor="notify-volume" className="text-sm font-medium text-gray-900">
                            {t("notify.volume")} <span className="text-xs font-normal text-gray-500">{Math.round(prefs.volume * 100)}%</span>
                        </label>
                        <input
                            id="notify-volume"
                            type="range"
                            min={0}
                            max={100}
                            step={5}
                            value={Math.round(prefs.volume * 100)}
                            onChange={(e) => setPrefs({ volume: Number(e.target.value) / 100 })}
                            onPointerUp={() => preview(prefs.tone)}
                            onKeyUp={() => preview(prefs.tone)}
                            className="mt-3 block w-full cursor-pointer accent-sky-600"
                        />
                    </div>
                </div>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                    type="button"
                    onClick={test}
                    className="rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-100"
                >
                    {t("notify.test")}
                </button>
            </div>
            <p className="mt-4 text-xs text-gray-500">{t("notify.ios")}</p>
        </section>
    )
}

export default NotificationsSection

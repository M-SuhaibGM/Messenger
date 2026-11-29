"use client"
import { Check } from "lucide-react"
import useT from "@/hooks/useT"
import usePrefs from "@/hooks/usePrefs"
import { setPrefs, type ThemeMode } from "@/lib/prefs"
import { ACCENT_PRESETS } from "@/lib/theme"
import { cn } from "@/lib/utils"
import type { Key } from "@/lib/i18n"

const THEMES: { id: ThemeMode; label: Key; hint: Key }[] = [
    { id: "light", label: "theme.light", hint: "theme.lightHint" },
    { id: "dark", label: "theme.dark", hint: "theme.darkHint" },
    { id: "custom", label: "theme.custom", hint: "theme.customHint" },
]

/** A tiny mock chat window showing what the theme looks like. Colours are fixed on purpose (not themed). */
const Preview = ({ bg, panel, line, accent }: { bg: string; panel: string; line: string; accent: string }) => (
    <div className="flex h-16 w-full overflow-hidden rounded-md border" style={{ background: bg, borderColor: line }} aria-hidden>
        <div className="w-1/4" style={{ background: panel, borderInlineEnd: `1px solid ${line}` }} />
        <div className="flex flex-1 flex-col justify-center gap-1.5 px-2">
            <span className="h-2 w-2/3 rounded-full" style={{ background: line }} />
            <span className="h-2 w-1/2 self-end rounded-full" style={{ background: accent }} />
            <span className="h-2 w-1/3 rounded-full" style={{ background: line }} />
        </div>
    </div>
)

const AppearanceSection = () => {
    const t = useT()
    const prefs = usePrefs()
    const customDark = prefs.customBase === "dark"

    const previewOf = (id: ThemeMode) => {
        if (id === "dark") return <Preview bg="#0a0a0a" panel="#141417" line="#2e2e33" accent="#0284c7" />
        if (id === "custom") {
            return customDark
                ? <Preview bg="#0a0a0a" panel="#141417" line="#2e2e33" accent={prefs.accent} />
                : <Preview bg="#ffffff" panel="#f3f4f6" line="#e5e7eb" accent={prefs.accent} />
        }
        return <Preview bg="#ffffff" panel="#f3f4f6" line="#e5e7eb" accent="#0284c7" />
    }

    return (
        <section id="appearance" className="scroll-mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">{t("settings.appearance.title")}</h2>
            <p className="text-sm text-gray-500">{t("settings.appearance.desc")}</p>

            <div role="radiogroup" aria-label={t("settings.appearance.title")} className="mt-5 grid gap-3 sm:grid-cols-3">
                {THEMES.map(({ id, label, hint }) => {
                    const selected = prefs.theme === id
                    return (
                        <button
                            key={id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => setPrefs({ theme: id })}
                            className={cn(
                                "rounded-xl border-2 p-3 text-start transition hover:bg-gray-50",
                                selected ? "border-sky-600 bg-sky-50/50" : "border-gray-200",
                            )}
                        >
                            {previewOf(id)}
                            <div className="mt-3 flex items-center justify-between gap-2">
                                <span className="text-sm font-semibold text-gray-900">{t(label)}</span>
                                {selected && <Check className="h-4 w-4 text-sky-600" aria-hidden />}
                            </div>
                            <p className="mt-0.5 text-xs text-gray-500">{t(hint)}</p>
                        </button>
                    )
                })}
            </div>

            {prefs.theme === "custom" && (
                <div className="mt-6 space-y-5 rounded-xl border border-gray-200 p-4">
                    <div>
                        <p className="text-sm font-medium text-gray-900">{t("theme.accent")}</p>
                        <div className="mt-3 flex flex-wrap items-center gap-3">
                            {ACCENT_PRESETS.map(({ id, hex }) => {
                                const active = prefs.accent.toLowerCase() === hex
                                return (
                                    <button
                                        key={id}
                                        type="button"
                                        onClick={() => setPrefs({ accent: hex })}
                                        aria-label={t(`theme.color.${id}` as Key)}
                                        title={t(`theme.color.${id}` as Key)}
                                        aria-pressed={active}
                                        className={cn(
                                            "flex h-9 w-9 items-center justify-center rounded-full ring-offset-2 ring-offset-background transition hover:scale-105",
                                            active && "ring-2 ring-gray-900",
                                        )}
                                        style={{ background: hex }}
                                    >
                                        {active && <Check className="h-4 w-4 text-white" strokeWidth={3} aria-hidden />}
                                    </button>
                                )
                            })}
                            <label className="ms-1 flex cursor-pointer items-center gap-2 text-xs text-gray-500">
                                <input
                                    type="color"
                                    value={prefs.accent}
                                    onChange={(e) => setPrefs({ accent: e.target.value })}
                                    aria-label={t("theme.anyColour")}
                                    className="h-9 w-9 cursor-pointer rounded-full border border-gray-300 bg-transparent p-0.5"
                                />
                                {t("theme.anyColour")}
                            </label>
                        </div>
                    </div>

                    <div>
                        <p className="text-sm font-medium text-gray-900">{t("theme.base")}</p>
                        <div role="radiogroup" aria-label={t("theme.base")} className="mt-3 inline-flex rounded-full bg-gray-100 p-1">
                            {(["light", "dark"] as const).map((base) => (
                                <button
                                    key={base}
                                    type="button"
                                    role="radio"
                                    aria-checked={prefs.customBase === base}
                                    onClick={() => setPrefs({ customBase: base })}
                                    className={cn(
                                        "rounded-full px-4 py-1.5 text-sm font-medium transition",
                                        prefs.customBase === base ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900",
                                    )}
                                >
                                    {t(base === "light" ? "theme.baseLight" : "theme.baseDark")}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </section>
    )
}

export default AppearanceSection

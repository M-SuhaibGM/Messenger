"use client"
import toast from "react-hot-toast"
import { Check } from "lucide-react"
import useT from "@/hooks/useT"
import usePrefs from "@/hooks/usePrefs"
import { translate } from "@/lib/i18n"
import { LANGS, setPrefs, type Lang } from "@/lib/prefs"
import { cn } from "@/lib/utils"

const LanguageSection = () => {
    const t = useT()
    const { lang } = usePrefs()

    const choose = (next: Lang) => {
        if (next === lang) return
        setPrefs({ lang: next })
        // Say it in the language that was just chosen.
        toast.success(translate(next, "settings.language.changed"))
    }

    return (
        <section id="language" className="scroll-mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">{t("settings.language.title")}</h2>
            <p className="text-sm text-gray-500">{t("settings.language.desc")}</p>

            <div role="radiogroup" aria-label={t("settings.language.title")} className="mt-5 grid gap-3 sm:grid-cols-2">
                {LANGS.map(({ id, label }) => {
                    const selected = lang === id
                    return (
                        <button
                            key={id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            lang={id}
                            dir={id === "ur" ? "rtl" : "ltr"}
                            onClick={() => choose(id)}
                            className={cn(
                                "flex items-center justify-between rounded-xl border-2 px-4 py-3 transition hover:bg-gray-50",
                                selected ? "border-sky-600 bg-sky-50/50" : "border-gray-200",
                            )}
                        >
                            <span className="text-base font-semibold text-gray-900">{label}</span>
                            {selected && <Check className="h-5 w-5 text-sky-600" aria-hidden />}
                        </button>
                    )
                })}
            </div>
        </section>
    )
}

export default LanguageSection

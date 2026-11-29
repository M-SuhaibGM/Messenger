"use client"
import { useCallback } from "react"
import { translate, type Key } from "@/lib/i18n"
import usePrefs from "./usePrefs"

/** `const t = useT()`  ->  `t("nav.chat")` or `t("some.key", { name })`. Re-renders when the language changes. */
const useT = () => {
    const { lang } = usePrefs()
    return useCallback((key: Key, vars?: Record<string, string | number>) => translate(lang, key, vars), [lang])
}

export default useT

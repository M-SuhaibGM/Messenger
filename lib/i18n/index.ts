import { getPrefs, type Lang } from "@/lib/prefs"
import en, { type Key } from "./en"
import ur from "./ur"

export type { Key }

const dictionaries: Record<Lang, Record<Key, string>> = { en, ur }

/** Looks a string up in `lang` and fills `{name}` placeholders. Falls back to English, then to the key itself. */
export const translate = (lang: Lang, key: Key, vars?: Record<string, string | number>) => {
    const text = dictionaries[lang]?.[key] ?? en[key] ?? key
    return vars ? text.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match)) : text
}

/** For code that is not a component (toasts in contexts, etc.): uses the language that is active right now. */
export const t = (key: Key, vars?: Record<string, string | number>) => translate(getPrefs().lang, key, vars)

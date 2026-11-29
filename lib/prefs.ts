import { accentVars, DEFAULT_ACCENT, HEX_RE } from "./theme"

export type ThemeMode = "light" | "dark" | "custom"
export type Lang = "en" | "ur"
export type Tone = "chime" | "pop" | "bell"

export const TONES: Tone[] = ["chime", "pop", "bell"]

export interface Prefs {
    theme: ThemeMode
    /** Accent colour used by the "custom" theme. */
    accent: string
    /** Light or dark surfaces for the "custom" theme. */
    customBase: "light" | "dark"
    lang: Lang
    /** Show notifications on this device (needs the browser's permission). */
    notify: boolean
    /** Show the message text in notifications (off: just "New message"). */
    preview: boolean
    /** Play a sound when a message arrives while the app is open. */
    sound: boolean
    tone: Tone
    /** 0 to 1 */
    volume: number
}

export const STORAGE_KEY = "messenger:prefs"

export const DEFAULT_PREFS: Prefs = { theme: "light", accent: DEFAULT_ACCENT, customBase: "light", lang: "en", notify: false, preview: true, sound: true, tone: "chime", volume: 0.7 }

export const LANGS: { id: Lang; label: string }[] = [
    { id: "en", label: "English" },
    { id: "ur", label: "اردو" },
]

/** Preferences live in this browser only (localStorage). The server-rendered HTML always uses the defaults. */
let current: Prefs = DEFAULT_PREFS
let loaded = false
const listeners = new Set<() => void>()

const sanitize = (raw: unknown): Prefs => {
    const p = (raw ?? {}) as Partial<Prefs>
    return {
        theme: p.theme === "dark" || p.theme === "custom" ? p.theme : "light",
        accent: typeof p.accent === "string" && HEX_RE.test(p.accent) ? p.accent : DEFAULT_ACCENT,
        customBase: p.customBase === "dark" ? "dark" : "light",
        lang: p.lang === "ur" ? "ur" : "en",
        notify: p.notify === true,
        preview: p.preview !== false,
        sound: p.sound !== false,
        tone: TONES.includes(p.tone as Tone) ? (p.tone as Tone) : "chime",
        volume: typeof p.volume === "number" && p.volume >= 0 && p.volume <= 1 ? p.volume : 0.7,
    }
}

export const isDark = (p: Prefs) => p.theme === "dark" || (p.theme === "custom" && p.customBase === "dark")

/** Writes the theme + language onto <html>. */
export const applyPrefs = (p: Prefs) => {
    const root = document.documentElement
    root.classList.toggle("dark", isDark(p))
    root.lang = p.lang
    root.dir = p.lang === "ur" ? "rtl" : "ltr"

    const vars = p.theme === "custom" ? accentVars(p.accent, isDark(p)) : {}
    for (const step of [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]) {
        const name = `--accent-${step}`
        if (vars[name]) root.style.setProperty(name, vars[name])
        else root.style.removeProperty(name)
    }
}

export const getPrefs = (): Prefs => {
    if (typeof window === "undefined") return DEFAULT_PREFS
    if (!loaded) {
        loaded = true
        try {
            current = sanitize(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null"))
        } catch {
            current = DEFAULT_PREFS
        }
    }
    return current
}

export const getServerPrefs = () => DEFAULT_PREFS

export const subscribePrefs = (listener: () => void) => {
    listeners.add(listener)
    const onStorage = (e: StorageEvent) => {
        if (e.key !== STORAGE_KEY) return
        loaded = false
        const next = getPrefs()
        applyPrefs(next)
        listeners.forEach((l) => l())
    }
    window.addEventListener("storage", onStorage)
    return () => {
        listeners.delete(listener)
        window.removeEventListener("storage", onStorage)
    }
}

export const setPrefs = (patch: Partial<Prefs>) => {
    current = sanitize({ ...getPrefs(), ...patch })
    // The pre-paint script in <head> only needs the saved accent variables to restore a custom theme.
    const vars = current.theme === "custom" ? accentVars(current.accent, isDark(current)) : undefined
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...current, vars }))
    } catch {
        /* storage full or blocked: the change still applies for this visit */
    }
    applyPrefs(current)
    listeners.forEach((l) => l())
}

/**
 * Runs in <head> before the first paint so there is no flash of the wrong theme/direction.
 * Keep it dependency free: it is inlined as a string.
 */
export const PRE_PAINT_SCRIPT = `try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)})||"null");if(p){var d=document.documentElement;var k=p.theme==="dark"||(p.theme==="custom"&&p.customBase==="dark");d.classList.toggle("dark",k);if(p.lang==="ur"){d.lang="ur";d.dir="rtl"}if(p.theme==="custom"&&p.vars){for(var n in p.vars){if(/^--accent-\\d+$/.test(n)&&/^[\\d ]+$/.test(p.vars[n]))d.style.setProperty(n,p.vars[n])}}}}catch(e){}`

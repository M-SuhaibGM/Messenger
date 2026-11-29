import { format, formatDistanceToNow } from "date-fns"
import { getPrefs } from "./prefs"

// date-fns has no Urdu locale, so Urdu uses the browser's Intl (ur-PK). English keeps date-fns.
// These read the language that is active right now; components that call them also call `useT()`,
// so they re-render (and re-format) when the language changes.
const isUrdu = () => getPrefs().lang === "ur"

const URDU_PATTERNS: Record<string, Intl.DateTimeFormatOptions> = {
    p: { hour: "numeric", minute: "2-digit" },
    PP: { day: "numeric", month: "short", year: "numeric" },
    "d MMM yyyy, p": { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" },
    "d MMMM yyyy": { day: "numeric", month: "long", year: "numeric" },
    "MMM yyyy": { month: "short", year: "numeric" },
}

/** Supported patterns: "p", "PP", "d MMM yyyy, p", "d MMMM yyyy", "MMM yyyy". */
export const formatDate = (date: Date | string | number, pattern: string) => {
    const value = new Date(date)
    const options = URDU_PATTERNS[pattern]
    return isUrdu() && options ? new Intl.DateTimeFormat("ur-PK", options).format(value) : format(value, pattern)
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
]

/** "3 hours ago" / "3 گھنٹے پہلے" */
export const ago = (iso: string) => {
    const date = new Date(iso)
    if (!isUrdu()) return formatDistanceToNow(date, { addSuffix: true })
    const seconds = Math.round((date.getTime() - Date.now()) / 1000)
    const rtf = new Intl.RelativeTimeFormat("ur-PK", { numeric: "auto" })
    for (const [unit, size] of UNITS) {
        if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit)
    }
    return rtf.format(0, "second")
}

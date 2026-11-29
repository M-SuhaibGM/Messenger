/** Accent-colour maths for the "Custom" theme. Pure functions, no DOM access. */

export const ACCENT_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const

export const DEFAULT_ACCENT = "#0284c7"

/** Ready-made accent colours offered in Settings. */
export const ACCENT_PRESETS = [
    { id: "sky", hex: "#0284c7" },
    { id: "indigo", hex: "#4f46e5" },
    { id: "violet", hex: "#7c3aed" },
    { id: "pink", hex: "#db2777" },
    { id: "rose", hex: "#e11d48" },
    { id: "orange", hex: "#ea580c" },
    { id: "emerald", hex: "#059669" },
    { id: "teal", hex: "#0d9488" },
] as const

export const HEX_RE = /^#[0-9a-fA-F]{6}$/

interface Hsl { h: number; s: number; l: number }

const hexToHsl = (hex: string): Hsl => {
    const r = parseInt(hex.slice(1, 3), 16) / 255
    const g = parseInt(hex.slice(3, 5), 16) / 255
    const b = parseInt(hex.slice(5, 7), 16) / 255
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const l = (max + min) / 2
    const d = max - min
    if (d === 0) return { h: 0, s: 0, l }
    const s = d / (1 - Math.abs(2 * l - 1))
    const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
    return { h: (h * 60 + 360) % 360, s, l }
}

const hslToTriplet = ({ h, s, l }: Hsl) => {
    const c = (1 - Math.abs(2 * l - 1)) * s
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
    const m = l - c / 2
    const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]
    return [r, g, b].map((v) => Math.round((v + m) * 255)).join(" ")
}

/**
 * CSS variables `--accent-50 … --accent-950` (space separated RGB, as Tailwind expects) for one accent colour.
 * Step 600 is the colour itself (darkened if needed so white text on it stays readable). On a dark base the
 * pale tints (50-200) and deep shades (800-950) swap places so chips and highlights stay dark.
 */
export const accentVars = (hex: string, dark: boolean): Record<string, string> => {
    const { h, s, l } = hexToHsl(HEX_RE.test(hex) ? hex : DEFAULT_ACCENT)
    const base = Math.min(l, 0.46)
    const sat = Math.max(0.3, s)
    const light: Record<number, number> = {
        50: 0.97, 100: 0.94, 200: 0.87, 300: 0.77, 400: (0.77 + base) / 2 + 0.05, 500: (0.77 + base) / 2 - 0.08,
        600: base, 700: base * 0.85, 800: base * 0.7, 900: base * 0.55, 950: base * 0.38,
    }
    const mirrored: Record<number, number> = dark
        ? { ...light, 50: light[950], 100: light[900], 200: light[800], 800: light[200], 900: light[100], 950: light[50] }
        : light
    return Object.fromEntries(
        ACCENT_STEPS.map((step) => [`--accent-${step}`, hslToTriplet({ h, s: step <= 100 || step >= 900 ? sat * 0.8 : sat, l: mirrored[step] })]),
    )
}

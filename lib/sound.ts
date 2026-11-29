import type { Tone } from "./prefs"

/**
 * Notification sounds are synthesised with the Web Audio API, so there are no audio files to ship or cache.
 * Each tone is a list of notes: [frequency Hz, start s, length s].
 */
const TONES: Record<Tone, { notes: [number, number, number][]; type: OscillatorType }> = {
    chime: { type: "sine", notes: [[880, 0, 0.18], [1318.5, 0.12, 0.32]] },
    pop: { type: "triangle", notes: [[520, 0, 0.09], [780, 0.07, 0.12]] },
    bell: { type: "sine", notes: [[1046.5, 0, 0.7], [1568, 0, 0.5], [2093, 0, 0.3]] },
}

let ctx: AudioContext | null = null

const getContext = () => {
    if (typeof window === "undefined") return null
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    ctx ??= new Ctor()
    return ctx
}

/** Browsers only let a page make sound after the user touched it once: call this from the first click/tap. */
export const unlockAudio = () => {
    const c = getContext()
    if (c?.state === "suspended") void c.resume().catch(() => undefined)
}

/** Plays `tone` at `volume` (0 to 1). Silently does nothing if the browser still blocks audio. */
export const playTone = (tone: Tone, volume: number) => {
    const c = getContext()
    if (!c || volume <= 0) return
    if (c.state === "suspended") void c.resume().catch(() => undefined)
    if (c.state !== "running" && c.state !== "suspended") return

    const { notes, type } = TONES[tone]
    const peak = Math.min(1, Math.max(0, volume)) * 0.4
    const now = c.currentTime

    for (const [freq, start, length] of notes) {
        const osc = c.createOscillator()
        const gain = c.createGain()
        osc.type = type
        osc.frequency.value = freq
        // Quick attack, smooth fade: no clicks.
        gain.gain.setValueAtTime(0.0001, now + start)
        gain.gain.exponentialRampToValueAtTime(peak, now + start + 0.01)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + start + length)
        osc.connect(gain).connect(c.destination)
        osc.start(now + start)
        osc.stop(now + start + length + 0.05)
    }
}

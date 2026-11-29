"use client"
import { useEffect } from "react"
import { applyPrefs, getPrefs } from "@/lib/prefs"

/** Applies the saved theme/language to <html> once the app has loaded (the pre-paint script covers the first frame). */
const PrefsSync = () => {
    useEffect(() => {
        applyPrefs(getPrefs())
    }, [])
    return null
}

export default PrefsSync

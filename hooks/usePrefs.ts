"use client"
import { useSyncExternalStore } from "react"
import { getPrefs, getServerPrefs, subscribePrefs } from "@/lib/prefs"

/** Theme + language preferences of this browser. Re-renders when they change. */
const usePrefs = () => useSyncExternalStore(subscribePrefs, getPrefs, getServerPrefs)

export default usePrefs

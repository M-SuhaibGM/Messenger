"use client"
import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from "react"

const STORAGE_KEY = "messenger:drawer"

interface DrawerContextValue {
    /** Whether the desktop side drawer (Messages / People list) is open. */
    open: boolean
    toggle: () => void
}

const DrawerContext = createContext<DrawerContextValue | null>(null)

export const useDrawer = () => {
    const ctx = useContext(DrawerContext)
    if (!ctx) throw new Error("useDrawer must be used inside <DrawerProvider>")
    return ctx
}

/** Holds the open/closed state of the side drawer and remembers it between visits. */
export const DrawerProvider = ({ children }: { children: ReactNode }) => {
    // Only rendered after sign-in (client side), so reading localStorage here is hydration-safe.
    const [open, setOpen] = useState(() =>
        typeof window === "undefined" ? true : window.localStorage.getItem(STORAGE_KEY) !== "closed",
    )

    const toggle = useCallback(() => {
        setOpen((current) => {
            window.localStorage.setItem(STORAGE_KEY, current ? "closed" : "open")
            return !current
        })
    }, [])

    const value = useMemo(() => ({ open, toggle }), [open, toggle])
    return <DrawerContext.Provider value={value}>{children}</DrawerContext.Provider>
}

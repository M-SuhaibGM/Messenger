"use client"
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react"
import { GoogleOAuthProvider } from "@react-oauth/google"
import toast from "react-hot-toast"
import { AUTH_LOGOUT_EVENT, authApi, refreshSession } from "@/lib/api"
import { tokenStore } from "@/lib/tokenStore"
import { t } from "@/lib/i18n"
import { connectSocket, disconnectSocket } from "@/lib/socket"
import { forgetPushOnServer } from "@/lib/notifications"
import type { AuthResponse, User } from "@/types/index"

type Status = "loading" | "authenticated" | "unauthenticated"

interface AuthContextValue {
    user: User | null
    status: Status
    login: (email: string, password: string) => Promise<void>
    register: (name: string, email: string, password: string) => Promise<void>
    loginWithGoogle: (credential: string) => Promise<void>
    logout: () => Promise<void>
    setUser: (user: User) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export const useAuth = () => {
    const ctx = useContext(AuthContext)
    if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>")
    return ctx
}

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? ""

const Provider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<User | null>(null)
    const [status, setStatus] = useState<Status>("loading")

    // The socket is created *before* the status flips, so components that render
    // only when authenticated can rely on it existing.
    const startSession = useCallback((session: AuthResponse) => {
        tokenStore.setAccess(session.accessToken)
        tokenStore.setRefresh(session.refreshToken)
        connectSocket()
        setUser(session.user)
        setStatus("authenticated")
    }, [])

    const endSession = useCallback(() => {
        tokenStore.clear()
        disconnectSocket()
        setUser(null)
        setStatus("unauthenticated")
    }, [])

    // Restore the session on first load using the stored refresh token.
    useEffect(() => {
        if (!tokenStore.getRefresh()) {
            setStatus("unauthenticated")
            return
        }
        refreshSession()
            .then((session) => (session ? startSession(session) : endSession()))
            .catch(() => {
                // Backend unreachable (e.g. waking up): keep the token, ask to retry.
                toast.error(t("common.cannotReachMoment"))
                setStatus("unauthenticated")
            })
    }, [startSession, endSession])

    // Session died (refresh failed) or the user logged out in another tab.
    useEffect(() => {
        const onLogout = () => endSession()
        const onStorage = (e: StorageEvent) => {
            if (e.key === tokenStore.refreshKey && e.newValue === null) endSession()
        }
        window.addEventListener(AUTH_LOGOUT_EVENT, onLogout)
        window.addEventListener("storage", onStorage)
        return () => {
            window.removeEventListener(AUTH_LOGOUT_EVENT, onLogout)
            window.removeEventListener("storage", onStorage)
        }
    }, [endSession])

    const login = useCallback(async (email: string, password: string) => {
        startSession(await authApi.login({ email, password }))
    }, [startSession])

    const register = useCallback(async (name: string, email: string, password: string) => {
        startSession(await authApi.register({ name, email, password }))
    }, [startSession])

    const loginWithGoogle = useCallback(async (credential: string) => {
        startSession(await authApi.google(credential))
    }, [startSession])

    const logout = useCallback(async () => {
        const refreshToken = tokenStore.getRefresh()
        // While the token still works: stop this browser receiving this account's notifications.
        await forgetPushOnServer()
        endSession()
        await authApi.logout(refreshToken)
    }, [endSession])

    const value = useMemo(
        () => ({ user, status, login, register, loginWithGoogle, logout, setUser }),
        [user, status, login, register, loginWithGoogle, logout],
    )

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const AuthProvider = ({ children }: { children: ReactNode }) => (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
        <Provider>{children}</Provider>
    </GoogleOAuthProvider>
)

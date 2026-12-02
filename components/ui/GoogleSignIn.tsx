"use client"
import { useEffect, useRef, useState } from "react"
import { CredentialResponse, GoogleLogin, useGoogleOAuth } from "@react-oauth/google"
import toast from "react-hot-toast"
import { useAuth } from "@/context/AuthContext"
import { getErrorMessage } from "@/lib/api"
import useT from "@/hooks/useT"

export const GOOGLE_ENABLED = Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID)

const GoogleG = () => (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
        <path fill="#EA4335" d="M24 9.5c3.5 0 6.600 1.200 9.100 3.600l6.800-6.800C35.800 2.400 30.300 0 24 0 14.600 0 6.500 5.400 2.600 13.200l7.900 6.100C12.400 13.600 17.700 9.500 24 9.500z" />
        <path fill="#4285F4" d="M46.500 24.500c0-1.600-.1-3.100-.4-4.500H24v9h12.700c-.6 3-2.300 5.500-4.800 7.200l7.600 5.900c4.400-4.100 7-10.100 7-17.600z" />
        <path fill="#FBBC05" d="M10.500 28.700A14.500 14.500 0 0 1 9.500 24c0-1.600.3-3.200.8-4.700l-7.900-6.100A24 24 0 0 0 0 24c0 3.900.9 7.500 2.600 10.800l7.900-6.100z" />
        <path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.600-5.900c-2.100 1.400-4.900 2.300-8.300 2.300-6.300 0-11.600-4.100-13.500-9.800l-7.900 6.100C6.500 42.600 14.600 48 24 48z" />
    </svg>
)

/**
 * "Sign in with Google". Google draws the real button inside an iframe once its script has loaded; until then
 * an identical-looking placeholder is shown so the button is visible the moment the page opens.
 */
const GoogleSignIn = ({ text = "continue_with" }: { text?: "signin_with" | "signup_with" | "continue_with" }) => {
    const t = useT()
    const { loginWithGoogle } = useAuth()
    const { scriptLoadedSuccessfully } = useGoogleOAuth()
    const [loading, setLoading] = useState(false)
    const [rendered, setRendered] = useState(false)
    const [failedToLoad, setFailedToLoad] = useState(false)
    const [width, setWidth] = useState(340)
    const wrapperRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const w = wrapperRef.current?.clientWidth
        if (w) setWidth(Math.max(200, Math.min(400, Math.floor(w))))
    }, [])

    // Hide the placeholder once Google's iframe has actually been drawn.
    useEffect(() => {
        const el = wrapperRef.current
        if (!el || !scriptLoadedSuccessfully) return
        const check = () => {
            if (el.querySelector("iframe")) { setRendered(true); return true }
            return false
        }
        if (check()) return
        const observer = new MutationObserver(() => check() && observer.disconnect())
        observer.observe(el, { childList: true, subtree: true })
        return () => observer.disconnect()
    }, [scriptLoadedSuccessfully])

    // Google fails silently when the origin isn't authorised or its script is blocked.
    useEffect(() => {
        if (!GOOGLE_ENABLED) return
        const timer = setTimeout(() => {
            if (!wrapperRef.current?.querySelector("iframe")) setFailedToLoad(true)
        }, 6000)
        return () => clearTimeout(timer)
    }, [])

    if (!GOOGLE_ENABLED) {
        if (process.env.NODE_ENV === "production") console.warn("Google sign-in disabled: NEXT_PUBLIC_GOOGLE_CLIENT_ID was not set at build time")
        return process.env.NODE_ENV !== "production" ? (
            <p className="text-center text-xs text-amber-600">Google sign-in is hidden: set NEXT_PUBLIC_GOOGLE_CLIENT_ID in .env.local and restart.</p>
        ) : null
    }

    const onSuccess = async (response: CredentialResponse) => {
        if (!response.credential) return void toast.error(t("google.failed"))
        setLoading(true)
        try {
            await loginWithGoogle(response.credential)
            toast.success(t("auth.loggedIn"))
        } catch (error) {
            toast.error(getErrorMessage(error, t("google.failed")))
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="flex flex-col items-center gap-2">
            <div ref={wrapperRef} className={`relative flex h-11 w-full justify-center ${loading ? "pointer-events-none opacity-60" : ""}`}>
                {/* Placeholder: sits under the real button and is hidden once Google's iframe has drawn. */}
                {!(scriptLoadedSuccessfully && rendered) && (
                    <div
                        aria-hidden={scriptLoadedSuccessfully}
                        style={{ width }}
                        className="absolute flex h-10 items-center justify-center gap-3 rounded-full border border-gray-300 bg-white text-sm font-medium text-gray-700"
                    >
                        <GoogleG />
                        {t(text === "signup_with" ? "google.signup" : text === "signin_with" ? "google.signin" : "google.continue")}
                    </div>
                )}
                {scriptLoadedSuccessfully && (
                    // color-scheme: light keeps Google's iframe transparent in dark mode (otherwise the browser paints a white box behind it).
                    <div className="[color-scheme:light]">
                        <GoogleLogin onSuccess={onSuccess} onError={() => toast.error(t("google.failed"))} text={text} shape="pill" width={String(width)} />
                    </div>
                )}
            </div>
            {failedToLoad && !rendered && (
                <p className="text-center text-xs text-amber-600">
                    Google button could not load. Add <b>{typeof window !== "undefined" ? window.location.origin : "this site"}</b> to
                    &quot;Authorised JavaScript origins&quot; for this client ID in Google Cloud Console, and check that accounts.google.com isn&apos;t blocked.
                </p>
            )}
        </div>
    )
}

export default GoogleSignIn

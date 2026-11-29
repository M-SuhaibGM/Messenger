"use client"
import { useState } from "react"
import { CredentialResponse, GoogleLogin } from "@react-oauth/google"
import toast from "react-hot-toast"
import { useAuth } from "@/context/AuthContext"
import { getErrorMessage } from "@/lib/api"

export const GOOGLE_ENABLED = Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID)

/** "Sign in with Google" button: sends Google's ID token to the backend, which verifies it and signs the user in. */
const GoogleSignIn = ({ text = "continue_with" }: { text?: "signin_with" | "signup_with" | "continue_with" }) => {
    const { loginWithGoogle } = useAuth()
    const [loading, setLoading] = useState(false)

    if (!GOOGLE_ENABLED) {
        // Make a missing config obvious while developing; stay invisible in production.
        return process.env.NODE_ENV !== "production" ? (
            <p className="text-xs text-amber-600 text-center">
                Google sign-in is hidden: set NEXT_PUBLIC_GOOGLE_CLIENT_ID in .env.local and restart.
            </p>
        ) : null
    }

    const onSuccess = async (response: CredentialResponse) => {
        if (!response.credential) return void toast.error("Google sign-in failed")
        setLoading(true)
        try {
            await loginWithGoogle(response.credential)
            toast.success("Logged in")
        } catch (error) {
            toast.error(getErrorMessage(error, "Google sign-in failed"))
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="flex flex-col items-center gap-2">
            <span className="text-xs text-gray-400">or</span>
            <div className={loading ? "pointer-events-none opacity-60" : ""}>
                <GoogleLogin
                    onSuccess={onSuccess}
                    onError={() => toast.error("Google sign-in failed")}
                    text={text}
                    shape="rectangular"
                    width="352"
                />
            </div>
        </div>
    )
}

export default GoogleSignIn

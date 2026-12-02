"use client"
import { ReactNode, useEffect, useRef, useState, useTransition } from "react"
import { usePathname, useRouter } from "next/navigation"
import { GoogleOAuthProvider } from "@react-oauth/google"
import { Loader2 } from "lucide-react"
import { useAuth } from "@/context/AuthContext"
import PrimaryButton from "@/components/ui/PrimaryButton"
import { AuthHero, Logo } from "@/components/ui/AuthLayout"
import AuthTitle from "@/components/ui/AuthTitle"
import { tokenStore } from "@/lib/tokenStore"
import useT from "@/hooks/useT"

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? ""

/**
 * Persistent shell for /  (log in) and /register (sign up). Because this layout stays mounted while
 * navigating between the two routes, the form and the photo can slide past each other
 * instead of the page reloading. The URL still changes, so each form keeps its own link.
 */
export default function AuthShell({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  const router = useRouter()
  const [opening, startTransition] = useTransition()
  const signedIn = status === "authenticated"
  const isRegister = usePathname() === "/register"
  const t = useT()

  // The form is always server-rendered. Only when the page opens with a saved session do we swap it for
  // "Signing you in…" (decided after mount so it matches the server HTML) until the refresh resolves.
  const [restoring, setRestoring] = useState(false)
  const startedLoading = useRef(status === "loading")
  useEffect(() => {
    if (startedLoading.current && tokenStore.getRefresh()) setRestoring(true)
  }, [])
  useEffect(() => {
    if (status === "unauthenticated") setRestoring(false)
    else if (status === "authenticated" && restoring) router.replace("/users")
  }, [status, restoring, router])

  const slide = "transition-transform duration-500 ease-in-out motion-reduce:transition-none"

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
    <main className="min-h-screen overflow-x-hidden bg-white">
      <div className="mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-6 py-10 lg:grid-cols-2">
        {/* The sliding section fills its whole grid column so a 100% shift lands exactly in the other column. */}
        <section className={`w-full ${slide} ${isRegister ? "lg:translate-x-[calc(100%+2.5rem)] lg:rtl:-translate-x-[calc(100%+2.5rem)]" : ""}`}>
          <div className="mx-auto w-full max-w-[420px] lg:mx-0">
          <Logo />
          <div key={isRegister && !signedIn ? "register" : "login"} className="animate-auth-in">
            <h1 className="mt-6 text-4xl font-semibold leading-tight tracking-tight text-gray-900 sm:text-5xl">
              <AuthTitle id={isRegister && !signedIn ? "register" : "login"} />
            </h1>
            <p className="mt-4 text-base text-gray-600">
              {t(signedIn ? "auth.signedInSub" : isRegister ? "auth.register.sub" : "auth.login.sub")}
            </p>
            <div className="mt-8">
              {restoring ? (
                <div role="status" className="flex items-center gap-3 text-gray-600">
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
                  {t("auth.signingIn")}
                </div>
              ) : signedIn ? (
                <PrimaryButton type="button" loading={opening} onClick={() => startTransition(() => router.push("/users"))} className="!w-auto px-10">
                  {t("auth.goToChat")}
                </PrimaryButton>
              ) : children}
            </div>
          </div>
          </div>
        </section>
        <section className={`hidden lg:block ${slide} ${isRegister ? "lg:-translate-x-[calc(100%+2.5rem)] lg:rtl:translate-x-[calc(100%+2.5rem)]" : ""}`}>
          <AuthHero />
        </section>
      </div>
    </main>
    </GoogleOAuthProvider>
  )
}

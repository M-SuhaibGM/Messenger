"use client"
import { ReactNode } from "react"
import { usePathname } from "next/navigation"
import { AuthHero, Logo } from "@/components/ui/AuthLayout"
import AuthTitle from "@/components/ui/AuthTitle"
import useT from "@/hooks/useT"

/**
 * Persistent shell for /  (log in) and /register (sign up). Because this layout stays mounted while
 * navigating between the two routes, the form and the photo can slide past each other
 * instead of the page reloading. The URL still changes, so each form keeps its own link.
 */
export default function AuthShell({ children }: { children: ReactNode }) {
  const isRegister = usePathname() === "/register"
  const t = useT()

  const slide = "transition-transform duration-500 ease-in-out motion-reduce:transition-none"

  return (
    <main className="min-h-screen overflow-x-hidden bg-white">
      <div className="mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-6 py-10 lg:grid-cols-2">
        {/* The sliding section fills its whole grid column so a 100% shift lands exactly in the other column. */}
        <section className={`w-full ${slide} ${isRegister ? "lg:translate-x-[calc(100%+2.5rem)] lg:rtl:-translate-x-[calc(100%+2.5rem)]" : ""}`}>
          <div className="mx-auto w-full max-w-[420px] lg:mx-0">
          <Logo />
          <div key={isRegister ? "register" : "login"} className="animate-auth-in">
            <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-gray-900 sm:text-5xl">
              <AuthTitle id={isRegister ? "register" : "login"} />
            </h1>
            <p className="mt-4 text-base text-gray-600">
              {t(isRegister ? "auth.register.sub" : "auth.login.sub")}
            </p>
            <div className="mt-8">{children}</div>
          </div>
          </div>
        </section>
        <section className={`hidden lg:block ${slide} ${isRegister ? "lg:-translate-x-[calc(100%+2.5rem)] lg:rtl:translate-x-[calc(100%+2.5rem)]" : ""}`}>
          <AuthHero />
        </section>
      </div>
    </main>
  )
}

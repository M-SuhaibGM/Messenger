import { ReactNode } from "react"
import Image from "next/image"

/** Illustration shown beside the auth forms (hidden on small screens). Shown whole, never cropped. */
export const AuthHero = ({ className = "" }: { className?: string }) => (
    <Image
        src="/auth-hero.jpg"
        alt=""
        aria-hidden
        width={568}
        height={824}
        priority
        sizes="(min-width: 1024px) 480px, 0px"
        className={`mx-auto h-auto max-h-[calc(100vh-5rem)] w-auto max-w-full object-contain ${className}`}
    />
)

export const Logo = () => (
    <svg viewBox="0 0 36 36" className="h-12 w-12" aria-label="Messenger">
        <path fill="#0084ff" d="M18 2C9 2 2 8.6 2 17c0 4.5 2 8.4 5.2 11v6l5.4-3c1.7.5 3.5.7 5.4.7 9 0 16-6.600 16-15S27 2 18 2z" />
        <path fill="#fff" d="m8.500 21.500 5-8 5 4 5-4-5 8-5-4-5 4z" />
    </svg>
)

/** Two-column auth page: form on the left, product illustration on the right (hidden on small screens). */
const AuthLayout = ({ title, subtitle, children }: { title: ReactNode; subtitle?: string; children: ReactNode }) => (
    <main className="min-h-screen bg-white">
        <div className="mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-6 py-10 lg:grid-cols-2">
            <section className="mx-auto w-full max-w-[420px] lg:mx-0">
                <Logo />
                <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-gray-900 sm:text-5xl">{title}</h1>
                {subtitle && <p className="mt-4 text-base text-gray-600">{subtitle}</p>}
                <div className="mt-8">{children}</div>
            </section>
            <section className="hidden lg:block">
                <AuthHero />
            </section>
        </div>
    </main>
)

export default AuthLayout

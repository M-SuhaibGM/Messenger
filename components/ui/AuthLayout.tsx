import { ReactNode } from "react"

const Bubble = ({ mine, children }: { mine?: boolean; children: ReactNode }) => (
    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
        <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-xs leading-snug ${mine ? "bg-[#0084ff] text-white" : "bg-gray-100 text-gray-800"}`}>
            {children}
        </div>
    </div>
)

/** Decorative phone with a fake conversation (pure CSS, no image assets). */
const PhoneMock = () => (
    <div aria-hidden className="relative mx-auto w-[270px] rounded-[2.5rem] border-[10px] border-gray-900 bg-white shadow-2xl">
        <div className="flex items-center gap-2 border-b px-4 pb-3 pt-5">
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-pink-400 to-orange-300" />
            <div>
                <p className="text-xs font-semibold">Veronica Jones</p>
                <p className="text-[10px] text-green-600">Active now</p>
            </div>
        </div>
        <div className="flex flex-col gap-2 px-3 py-4">
            <Bubble>Hey! Hope you&apos;re having an awesome birthday!</Bubble>
            <Bubble mine>Thanks!! Took the day off and went to the beach with my dog 🐶</Bubble>
            <Bubble>Wowww amazing. How about next Sat for brunch?</Bubble>
            <Bubble mine>Woo! Can&apos;t wait!</Bubble>
            <Bubble>I&apos;ll book a table 🎉</Bubble>
        </div>
        <div className="mx-3 mb-4 rounded-full bg-gray-100 px-3 py-2 text-[10px] text-gray-400">Aa</div>
    </div>
)

const Logo = () => (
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
                <PhoneMock />
            </section>
        </div>
    </main>
)

export default AuthLayout

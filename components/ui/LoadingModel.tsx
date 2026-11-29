"use client"
import useT from "@/hooks/useT"

/**
 * Full-screen blue loader: a floating chat bubble with typing dots, soft ripples and an
 * indeterminate progress bar. Used for page loads and as a blocking overlay for slow actions.
 */
const LoadingModel = ({ label }: { label?: string }) => {
    const t = useT()
    return (
        <div
            role="status"
            aria-live="polite"
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background bg-gradient-to-b from-sky-50 via-background to-sky-100/60 dark:from-background dark:via-background dark:to-background"
        >
            <div className="relative flex h-32 w-32 items-center justify-center">
                <span className="loader-ripple absolute h-20 w-20 rounded-full bg-sky-400/30" />
                <span className="loader-ripple absolute h-20 w-20 rounded-full bg-sky-400/30 [animation-delay:1.1s]" />

                <div className="loader-float relative">
                    <svg viewBox="0 0 64 64" className="h-20 w-20 drop-shadow-[0_10px_20px_rgb(var(--accent-600,2_132_199)/0.35)]" aria-hidden>
                        <defs>
                            <linearGradient id="loader-bubble" x1="0" y1="0" x2="1" y2="1">
                                <stop offset="0%" stopColor="rgb(var(--accent-400, 56 189 248))" />
                                <stop offset="100%" stopColor="rgb(var(--accent-700, 3 105 161))" />
                            </linearGradient>
                        </defs>
                        <path
                            fill="url(#loader-bubble)"
                            d="M32 5C16.5 5 5 15.6 5 29c0 7.300 3.500 13.600 9.200 17.800V58l10.600-5.800c2.300.6 4.700.8 7.200.8 15.500 0 27-10.600 27-24S47.500 5 32 5z"
                        />
                    </svg>
                    <div className="absolute inset-x-0 top-[34%] flex justify-center gap-1.5">
                        <span className="loader-dot h-2 w-2 rounded-full bg-white" />
                        <span className="loader-dot h-2 w-2 rounded-full bg-white [animation-delay:0.15s]" />
                        <span className="loader-dot h-2 w-2 rounded-full bg-white [animation-delay:0.3s]" />
                    </div>
                </div>
            </div>

            <p className="mt-4 text-base font-semibold tracking-tight text-foreground">{label ?? t("loader.title")}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t("loader.sub")}</p>

            <div className="mt-6 h-1.5 w-48 overflow-hidden rounded-full bg-sky-200/70 dark:bg-sky-100">
                <div className="loader-bar h-full w-2/5 rounded-full bg-gradient-to-r from-sky-400 to-sky-600" />
            </div>
        </div>
    )
}

export default LoadingModel

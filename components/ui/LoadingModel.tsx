"use client"
import useT from "@/hooks/useT"

/**
 * Full-screen blue loader: a chat bubble with typing dots and an
 * indeterminate progress bar. Used for page loads and as a blocking overlay for slow actions.
 */
const LoadingModel = ({ label }: { label?: string }) => {
    const t = useT()
    return (
        <div
            role="status"
            aria-live="polite"
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background"
        >
            <div className="relative flex h-32 w-32 items-center justify-center">
                <div className="relative">
                    <svg viewBox="0 0 64 64" className="h-20 w-20" aria-hidden>
                        <path
                            fill="rgb(var(--accent-600, 2 132 199))"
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
                <div className="loader-bar h-full w-2/5 rounded-full bg-sky-600" />
            </div>
        </div>
    )
}

export default LoadingModel

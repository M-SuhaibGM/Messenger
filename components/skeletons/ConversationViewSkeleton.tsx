import { Skeleton } from "@/components/ui/skeleton"

const bubbles = [
    { mine: false, width: "w-48" },
    { mine: false, width: "w-64" },
    { mine: true, width: "w-56" },
    { mine: false, width: "w-40" },
    { mine: true, width: "w-72" },
    { mine: true, width: "w-36" },
]

/** Placeholder for an open chat: header, message bubbles and the input bar. */
const ConversationViewSkeleton = () => (
    <div role="status" aria-busy="true" className="flex h-full flex-col">
        <span className="sr-only">Loading conversation…</span>

        <div className="flex w-full items-center justify-between border-b bg-white px-4 py-3 shadow-sm lg:px-6">
            <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-16" />
                </div>
            </div>
            <Skeleton className="h-6 w-8 rounded-full" />
        </div>

        <div className="flex-1 space-y-5 overflow-hidden p-4">
            {bubbles.map((bubble, i) => (
                <div key={i} className={bubble.mine ? "flex justify-end" : "flex items-end gap-3"}>
                    {!bubble.mine && <Skeleton className="h-8 w-8 shrink-0 rounded-full" />}
                    <Skeleton className={`h-10 max-w-[75%] rounded-2xl ${bubble.width}`} />
                </div>
            ))}
        </div>

        <div className="flex items-center gap-3 border-t bg-white px-4 py-4 lg:gap-4">
            <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
            <Skeleton className="h-10 flex-1 rounded-full" />
            <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
        </div>
    </div>
)

export default ConversationViewSkeleton

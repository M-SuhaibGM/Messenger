import { Skeleton } from "@/components/ui/skeleton"

const Row = () => (
    <div className="flex items-center gap-3 py-3">
        <Skeleton className="h-11 w-11 rounded-full" />
        <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-56 max-w-full" />
        </div>
        <Skeleton className="h-8 w-20 rounded-full" />
    </div>
)

/** Placeholder for the Invite page: heading, form card and two lists. */
const InviteSkeleton = () => (
    <div role="status" aria-busy="true" className="h-full overflow-y-auto bg-gray-50 pb-24 lg:pb-8">
        <span className="sr-only">Loading invites…</span>
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
            <Skeleton className="mt-6 h-8 w-48" />
            <Skeleton className="mt-2 h-4 w-full max-w-lg" />

            <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                <Skeleton className="h-4 w-24" />
                <div className="mt-2 flex gap-3">
                    <Skeleton className="h-10 flex-1" />
                    <Skeleton className="h-10 w-32" />
                </div>
            </div>

            {[0, 1].map((i) => (
                <div key={i} className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <Skeleton className="h-6 w-40" />
                    <Skeleton className="mt-2 h-4 w-56" />
                    <div className="mt-4 divide-y divide-gray-100">
                        <Row />
                        <Row />
                    </div>
                </div>
            ))}
        </div>
    </div>
)

export default InviteSkeleton

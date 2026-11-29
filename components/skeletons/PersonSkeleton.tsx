import { Skeleton } from "@/components/ui/skeleton"

/** Placeholder for a person's details page: navbar + details card. */
const PersonSkeleton = () => (
    <div role="status" aria-busy="true" className="flex h-full flex-col bg-gray-50">
        <span className="sr-only">Loading…</span>
        <div className="flex w-full items-center gap-3 border-b bg-white px-4 py-3 shadow-sm lg:px-6">
            <Skeleton className="h-12 w-12 rounded-full" />
            <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-52 max-w-full" />
            </div>
            <Skeleton className="hidden h-8 w-36 sm:block" />
        </div>
        <div className="flex flex-1 items-center justify-center px-4">
            <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                <Skeleton className="mx-auto h-24 w-24 rounded-full" />
                <Skeleton className="mx-auto mt-4 h-6 w-40" />
                <Skeleton className="mx-auto mt-2 h-4 w-52" />
                <Skeleton className="mt-6 h-5 w-full" />
                <Skeleton className="mt-4 h-5 w-full" />
                <Skeleton className="mt-6 h-11 w-full rounded-full" />
            </div>
        </div>
    </div>
)

export default PersonSkeleton

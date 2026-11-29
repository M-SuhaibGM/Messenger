import { Skeleton } from "@/components/ui/skeleton"

/** Placeholder for the "pick someone / select a chat" landing panes. */
const CenteredSkeleton = ({ withIcon = false }: { withIcon?: boolean }) => (
    <div role="status" aria-busy="true" className="hidden h-full items-center justify-center bg-gray-50 px-8 lg:flex">
        <span className="sr-only">Loading…</span>
        <div className="flex flex-col items-center">
            {withIcon && <Skeleton className="mb-6 h-16 w-16 rounded-2xl" />}
            <Skeleton className="h-8 w-64" />
            <Skeleton className="mt-3 h-4 w-72 max-w-full" />
        </div>
    </div>
)

export default CenteredSkeleton

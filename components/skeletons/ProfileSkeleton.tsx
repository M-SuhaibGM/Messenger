import { Skeleton } from "@/components/ui/skeleton"

/** Placeholder for the profile page: banner + avatar, details form and account card. */
const ProfileSkeleton = () => (
    <div role="status" aria-busy="true" className="h-full overflow-y-auto bg-gray-50 pb-24 lg:pb-8">
        <span className="sr-only">Loading your profile…</span>
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
            <div className="mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                <Skeleton className="h-28 rounded-none sm:h-36" />
                <div className="px-6 pb-6">
                    <div className="-mt-12 flex items-end justify-between sm:-mt-14">
                        <Skeleton className="h-24 w-24 rounded-full border-4 border-white sm:h-28 sm:w-28" />
                        <Skeleton className="h-9 w-36 rounded-full" />
                    </div>
                    <Skeleton className="mt-4 h-7 w-48" />
                    <Skeleton className="mt-2 h-4 w-60" />
                </div>
            </div>

            <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                <Skeleton className="h-6 w-24" />
                <Skeleton className="mt-2 h-4 w-44" />
                <div className="mt-5 space-y-4">
                    {[0, 1, 2].map((i) => (
                        <div key={i} className="space-y-2">
                            <Skeleton className="h-4 w-20" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                    ))}
                </div>
                <div className="mt-6 flex justify-end">
                    <Skeleton className="h-10 w-32" />
                </div>
            </div>

            <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                <Skeleton className="h-6 w-24" />
                <Skeleton className="mt-2 h-4 w-64" />
                <Skeleton className="mt-4 h-10 w-28" />
            </div>
        </div>
    </div>
)

export default ProfileSkeleton

"use client"
import Link from "next/link"
import { Avatar, AvatarImage } from "@/components/ui/avatar"
import { useAuth } from "@/context/AuthContext"

/** Signed-in user card pinned to the bottom of the side drawer (desktop). */
const ProfileCard = () => {
    const { user } = useAuth()
    if (!user) return null

    return (
        <div className="hidden items-center border-t p-3 lg:flex">
            <Link
                href="/profile"
                className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-2 transition hover:bg-neutral-100"
            >
                <Avatar>
                    <AvatarImage src={user.image ?? "/user.png"} className="object-cover" />
                </Avatar>
                <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-900">{user.name}</p>
                    <p className="truncate text-xs text-gray-500">{user.email}</p>
                </div>
            </Link>
        </div>
    )
}

export default ProfileCard

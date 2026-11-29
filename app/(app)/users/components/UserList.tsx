"use client"
import { useMemo, useState } from "react"
import Link from "next/link"
import { Search, UserPlus } from "lucide-react"
import { Contact } from "@/types/index"
import DrawerToggle from "@/components/shell/DrawerToggle"
import { Input } from "@/components/ui/input"
import UserBox from "./UserBox"

interface Props {
    users: Contact[]
}

/** People = my invite list (accepted invites only), with search by name or email. */
const UserList = ({ users }: Props) => {
    const [query, setQuery] = useState("")

    const results = useMemo(() => {
        const q = query.trim().toLowerCase()
        if (!q) return users
        return users.filter((u) => (u.name ?? "").toLowerCase().includes(q) || (u.email ?? "").toLowerCase().includes(q))
    }, [users, query])

    return (
        <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-2 px-5 py-4">
                <div className="text-2xl font-bold text-neutral-800">
                    People
                </div>
                <DrawerToggle />
            </div>

            <div className="px-5 pb-3">
                <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden />
                    <Input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search people"
                        aria-label="Search people"
                        className="rounded-full bg-gray-100 pl-9"
                    />
                </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-20 lg:pb-4">
                {users.length === 0 ? (
                    <div className="flex flex-col items-center px-2 py-10 text-center">
                        <p className="text-sm font-medium text-gray-900">Your invite list is empty</p>
                        <p className="mt-1 text-sm text-gray-500">You can chat with people once they accept your invite.</p>
                        <Link
                            href="/invite"
                            className="mt-4 inline-flex items-center gap-2 rounded-full bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700"
                        >
                            <UserPlus className="h-4 w-4" />
                            Invite someone
                        </Link>
                    </div>
                ) : results.length === 0 ? (
                    <p className="px-2 py-10 text-center text-sm text-gray-500">No one matches “{query.trim()}”.</p>
                ) : (
                    results.map((item) => <UserBox key={item.id} data={item} />)
                )}
            </div>
        </div>
    )
}

export default UserList

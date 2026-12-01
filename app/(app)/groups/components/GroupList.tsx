"use client"
import { useMemo, useState } from "react"
import Link from "next/link"
import { Plus, Search, UsersRound } from "lucide-react"
import DrawerToggle from "@/components/shell/DrawerToggle"
import { Input } from "@/components/ui/input"
import { useConversations } from "@/context/ConversationsContext"
import useConversation from "@/hooks/useConversation"
import useT from "@/hooks/useT"
import ConversationBox from "@/app/(app)/conversations/component/ConversationBox"

export const createGroupBtn =
    "inline-flex items-center gap-2 rounded-full bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700"

/** Groups sidebar: search by group name, or start a new group when there is none yet. */
const GroupList = () => {
    const { groups } = useConversations()
    const { conversationId } = useConversation()
    const t = useT()
    const [query, setQuery] = useState("")

    const results = useMemo(() => {
        const q = query.trim().toLowerCase()
        if (!q) return groups
        return groups.filter((g) => (g.name ?? "").toLowerCase().includes(q))
    }, [groups, query])

    return (
        <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-2 px-5 py-4">
                <div className="text-2xl font-semibold text-neutral-800">{t("groups.title")}</div>
                <div className="flex items-center gap-1">
                    <Link
                        href="/groups/new"
                        aria-label={t("groups.createAria")}
                        title={t("groups.createAria")}
                        className="rounded-full bg-gray-100 p-2 text-gray-600 transition hover:opacity-75"
                    >
                        <Plus size={20} />
                    </Link>
                    <DrawerToggle />
                </div>
            </div>

            <div className="px-5 pb-3">
                <div className="relative">
                    <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden />
                    <Input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={t("groups.search")}
                        aria-label={t("groups.searchAria")}
                        autoComplete="off"
                        className="rounded-full bg-gray-100 ps-9"
                    />
                </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-20 lg:pb-4">
                {groups.length === 0 ? (
                    <div className="flex flex-col items-center px-2 py-10 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-50 text-sky-600">
                            <UsersRound className="h-6 w-6" />
                        </div>
                        <p className="mt-3 text-sm font-medium text-gray-900">{t("groups.none")}</p>
                        <p className="mt-1 text-sm text-gray-500">{t("groups.noneDesc")}</p>
                        <Link href="/groups/new" className={`mt-4 ${createGroupBtn}`}>
                            <Plus className="h-4 w-4" />
                            {t("groups.create")}
                        </Link>
                    </div>
                ) : results.length === 0 ? (
                    <p className="px-2 py-10 text-center text-sm text-gray-500">{t("groups.noMatch", { q: query.trim() })}</p>
                ) : (
                    results.map((item) => <ConversationBox key={item.id} data={item} selected={conversationId === item.id} />)
                )}
            </div>
        </div>
    )
}

export default GroupList

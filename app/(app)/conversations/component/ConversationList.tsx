"use client"
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Search } from "lucide-react";
import useConversation from "@/hooks/useConversation";
import { useConversations } from "@/context/ConversationsContext";
import { useContacts } from "@/context/ContactsContext";
import { useAuth } from "@/context/AuthContext";
import DrawerToggle from "@/components/shell/DrawerToggle";
import Avataar from "@/components/ui/Avataar";
import { Input } from "@/components/ui/input";
import { conversationsApi, getErrorMessage } from "@/lib/api";
import useT from "@/hooks/useT";
import ConversationBox from "./ConversationBox";

const matches = (q: string, ...fields: (string | null | undefined)[]) =>
    fields.some((field) => (field ?? "").toLowerCase().includes(q))

/** One-to-one chats. Groups live in their own section (Groups). Search covers my chats and my invite list (accepted invites). */
const ConversationList = () => {
    const t = useT()
    const router = useRouter()
    const { user: me } = useAuth()
    const { chats, addConversation } = useConversations()
    const { contacts } = useContacts()
    const { conversationId } = useConversation()
    const [query, setQuery] = useState("")
    const [opening, setOpening] = useState<string | null>(null)

    const q = query.trim().toLowerCase()

    // Chats whose other person matches by name or email.
    const chatResults = useMemo(() => {
        if (!q) return chats
        return chats.filter((chat) => {
            const other = chat.users.find((u) => u.id !== me?.id)
            return matches(q, chat.name, other?.name, other?.email)
        })
    }, [chats, q, me?.id])

    // People from my invite list who match but have no chat yet: one click starts it.
    const newPeople = useMemo(() => {
        if (!q) return []
        const chatting = new Set(chats.flatMap((chat) => chat.users.map((u) => u.id)))
        return contacts.filter((c) => !chatting.has(c.id) && matches(q, c.name, c.email))
    }, [contacts, chats, q])

    const startChat = async (userId: string) => {
        if (opening) return
        setOpening(userId)
        try {
            const conversation = await conversationsApi.createDirect(userId)
            addConversation(conversation)
            setQuery("")
            router.push(`/conversations/${conversation.id}`)
        } catch (error) {
            toast.error(getErrorMessage(error, t("conv.openFailed")))
        } finally {
            setOpening(null)
        }
    }

    const nothingFound = q && chatResults.length === 0 && newPeople.length === 0

    return (
        <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-2 px-5 pb-4 pt-4">
                <div className="text-2xl font-semibold text-neutral-800">
                    {t("conv.messages")}
                </div>
                <DrawerToggle />
            </div>

            <div className="px-5 pb-3">
                <div className="relative">
                    <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden />
                    <Input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={t("conv.search")}
                        aria-label={t("conv.search")}
                        autoComplete="off"
                        className="rounded-full bg-gray-100 ps-9"
                    />
                </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-20 lg:pb-4">
                {chatResults.map((item) => (
                    <ConversationBox key={item.id} data={item} selected={conversationId === item.id} />
                ))}

                {newPeople.length > 0 && (
                    <>
                        <p className="px-3 pb-1 pt-4 text-xs font-medium text-gray-500">{t("conv.searchPeople")}</p>
                        {newPeople.map((person) => (
                            <button
                                key={person.id}
                                type="button"
                                disabled={!!opening}
                                onClick={() => startChat(person.id)}
                                className="flex w-full items-center gap-3 rounded-lg bg-white p-3 text-start transition hover:bg-neutral-100 disabled:opacity-60"
                            >
                                <Avataar user={person} />
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium text-gray-900">{person.name}</p>
                                    <p className="truncate text-xs text-gray-500">{person.email}</p>
                                </div>
                            </button>
                        ))}
                    </>
                )}

                {nothingFound && (
                    <p className="px-2 py-10 text-center text-sm text-gray-500">{t("conv.noMatch", { q: query.trim() })}</p>
                )}
            </div>
        </div>
    )
}

export default ConversationList

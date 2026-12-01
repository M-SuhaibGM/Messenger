"use client"
import { useMemo, useState } from "react"
import toast from "react-hot-toast"
import { Check, Loader2, Search } from "lucide-react"
import { HiChevronLeft } from "react-icons/hi"
import { Avatar, AvatarImage } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { useContacts } from "@/context/ContactsContext"
import useT from "@/hooks/useT"
import { conversationsApi, getErrorMessage } from "@/lib/api"
import { cn } from "@/lib/utils"

interface Props {
    groupId: string
    /** People already in the group. */
    memberIds: string[]
    onBack: () => void
}

/** Group admin: pick people from the invite list who are not in the group yet (shown inside the drawer). */
const AddMembers = ({ groupId, memberIds, onBack }: Props) => {
    const t = useT()
    const { contacts } = useContacts()
    const [query, setQuery] = useState("")
    const [picked, setPicked] = useState<string[]>([])
    const [saving, setSaving] = useState(false)

    const candidates = useMemo(() => {
        const q = query.trim().toLowerCase().replace(/^@/, "")
        return contacts
            .filter((c) => !memberIds.includes(c.id))
            .filter((c) => !q || [c.name, c.username, c.email].some((field) => (field ?? "").toLowerCase().includes(q)))
    }, [contacts, memberIds, query])

    const toggle = (id: string) => setPicked((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]))

    const onAdd = async () => {
        setSaving(true)
        try {
            await conversationsApi.addMembers(groupId, picked) // the new list comes back through `conversation:update`
            toast.success(t("group.added"))
            onBack()
        } catch (error) {
            toast.error(getErrorMessage(error, t("group.addFailed")))
            setSaving(false)
        }
    }

    return (
        <div className="flex h-full flex-col bg-white shadow-xl">
            <div className="flex items-center gap-3 px-4 py-4">
                <button type="button" onClick={onBack} aria-label={t("groups.stepBack")} className="text-gray-500 hover:text-gray-700">
                    <HiChevronLeft size={28} className="rtl-flip" />
                </button>
                <h2 className="text-base font-medium text-gray-900">{t("group.addTitle")}</h2>
            </div>
            <div className="px-6 pb-3">
                <div className="relative">
                    <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden />
                    <Input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={t("groups.searchPeople")}
                        aria-label={t("groups.searchPeople")}
                        autoComplete="off"
                        className="rounded-full bg-gray-100 ps-9"
                    />
                </div>
            </div>
            <ul className="min-h-0 flex-1 overflow-y-auto px-4">
                {candidates.map((c) => (
                    <li key={c.id}>
                        <button type="button" onClick={() => toggle(c.id)} className="flex w-full items-center gap-4 rounded-lg p-2 text-start transition hover:bg-gray-100">
                            <Avatar className="h-12 w-12">
                                <AvatarImage src={c.image ?? "/user.png"} alt="" className="object-cover" />
                            </Avatar>
                            <span className="min-w-0 flex-1 truncate text-sm font-medium text-gray-900">{c.name}</span>
                            <span className={cn("flex h-5 w-5 items-center justify-center rounded-full border", picked.includes(c.id) ? "border-sky-600 bg-sky-600 text-white" : "border-gray-300")}>
                                {picked.includes(c.id) && <Check className="h-3 w-3" />}
                            </span>
                        </button>
                    </li>
                ))}
                {candidates.length === 0 && <li className="py-8 text-center text-sm text-gray-500">{t("group.addNone")}</li>}
            </ul>
            <div className="border-t px-6 py-3">
                <button
                    type="button"
                    onClick={onAdd}
                    disabled={!picked.length || saving}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    {t("group.addBtn")}
                </button>
            </div>
        </div>
    )
}

export default AddMembers

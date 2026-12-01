"use client"
import { useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { HiChat, HiChevronLeft } from "react-icons/hi"
import { Loader2 } from "lucide-react"
import { Avatar, AvatarImage } from "@/components/ui/avatar"
import { useContacts } from "@/context/ContactsContext"
import useActiveList from "@/hooks/useActiveList"
import useT from "@/hooks/useT"
import { conversationsApi, getErrorMessage } from "@/lib/api"
import { formatDate } from "@/lib/dates"

const formatTime = (iso: string) => formatDate(iso, "d MMM yyyy, p")

/** Details of one person in my invite list: navbar (photo, name, email, time the invite was accepted) + actions. */
const PersonPage = () => {
    const { userId } = useParams<{ userId: string }>()
    const router = useRouter()
    const t = useT()
    const { contacts } = useContacts()
    const { members } = useActiveList()
    const [starting, setStarting] = useState(false)

    const person = contacts.find((c) => c.id === userId)

    if (!person) {
        return (
            <div className="flex h-full flex-col items-center justify-center gap-3 bg-gray-50 px-6 text-center">
                <h1 className="text-xl font-semibold text-gray-900">{t("person.notInList")}</h1>
                <p className="text-sm text-gray-500">{t("person.notInListDesc")}</p>
                <div className="mt-2 flex gap-3">
                    <Link href="/invite" className="rounded-full bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700">
                        {t("people.inviteSomeone")}
                    </Link>
                    <Link href="/users" className="rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 lg:hidden">
                        {t("person.back")}
                    </Link>
                </div>
            </div>
        )
    }

    const isActive = members.includes(person.id)

    const startChat = async () => {
        setStarting(true)
        try {
            const conversation = await conversationsApi.createDirect(person.id)
            router.push(`/conversations/${conversation.id}`)
        } catch (error) {
            toast.error(getErrorMessage(error))
            setStarting(false)
        }
    }

    return (
        <div className="flex h-full flex-col bg-gray-50">
            <header className="flex w-full items-center gap-3 border-b bg-white px-4 py-3 shadow-sm lg:px-6">
                <Link href="/users" aria-label={t("person.back")} className="text-sky-500 transition hover:text-sky-600 lg:hidden">
                    <HiChevronLeft size={32} className="rtl-flip" />
                </Link>
                <Avatar className="h-12 w-12">
                    <AvatarImage src={person.image ?? "/user.png"} className="object-cover" />
                </Avatar>
                <div className="min-w-0 flex-1">
                    <h1 className="truncate text-base font-semibold text-gray-900">{person.name}</h1>
                    <p className="truncate text-sm text-gray-500">{person.email}</p>
                </div>
                <div className="hidden shrink-0 text-end sm:block">
                    <p className="text-xs text-gray-400">{t("person.inviteAccepted")}</p>
                    <p className="text-sm font-medium text-gray-700">
                        <time dateTime={person.connectedAt}>{formatTime(person.connectedAt)}</time>
                    </p>
                </div>
            </header>

            <div className="flex flex-1 items-center justify-center overflow-y-auto px-4 pb-24 pt-6 lg:pb-6">
                <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm">
                    <Avatar className="mx-auto h-24 w-24 border-4 border-white shadow-md">
                        <AvatarImage src={person.image ?? "/user.png"} className="object-cover" />
                    </Avatar>
                    <h2 className="mt-4 text-xl font-semibold text-gray-900">{person.name}</h2>
                    {person.username && <p className="text-sm text-gray-500">@{person.username}</p>}
                    {person.bio && <p className="mt-2 break-words text-sm text-gray-600">{person.bio}</p>}
                    {person.role && (
                        <span className="mt-2 inline-block rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">{person.role}</span>
                    )}

                    <dl className="mt-6 divide-y divide-gray-100 text-start text-sm">
                        <div className="flex justify-between gap-4 py-3">
                            <dt className="text-gray-500">{t("person.email")}</dt>
                            <dd className="truncate font-medium text-gray-900">{person.email}</dd>
                        </div>
                        {person.role && (
                            <div className="flex justify-between gap-4 py-3">
                                <dt className="text-gray-500">{t("person.role")}</dt>
                                <dd className="truncate font-medium text-gray-900">{person.role}</dd>
                            </div>
                        )}
                        <div className="flex justify-between gap-4 py-3">
                            <dt className="text-gray-500">{t("person.status")}</dt>
                            <dd className="flex items-center gap-2 font-medium text-gray-900">
                                <span className={isActive ? "h-2 w-2 rounded-full bg-green-500" : "h-2 w-2 rounded-full bg-gray-300"} />
                                {isActive ? t("person.activeNow") : t("chat.offline")}
                            </dd>
                        </div>
                        <div className="flex justify-between gap-4 py-3">
                            <dt className="text-gray-500">{t("person.inviteAccepted")}</dt>
                            <dd className="font-medium text-gray-900">
                                <time dateTime={person.connectedAt}>{formatTime(person.connectedAt)}</time>
                            </dd>
                        </div>
                    </dl>

                    <button
                        type="button"
                        onClick={startChat}
                        disabled={starting}
                        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-60"
                    >
                        {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : <HiChat className="h-5 w-5" />}
                        {starting ? t("person.opening") : t("person.send")}
                    </button>
                </div>
            </div>
        </div>
    )
}

export default PersonPage

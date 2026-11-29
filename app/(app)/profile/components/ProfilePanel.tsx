"use client"
import { useMemo } from "react"
import Link from "next/link"
import { Check, ChevronRight, Circle, IdCard, ShieldCheck, UserCircle, UserPlus, UsersRound } from "lucide-react"
import DrawerToggle from "@/components/shell/DrawerToggle"
import { Avatar, AvatarImage } from "@/components/ui/avatar"
import { useAuth } from "@/context/AuthContext"
import { useContacts } from "@/context/ContactsContext"
import useT from "@/hooks/useT"
import { formatDate } from "@/lib/dates"
import { useConversations } from "@/context/ConversationsContext"
import { cn } from "@/lib/utils"

/** Scroll a section/field of the profile page into view and, for inputs, focus it. */
const jumpTo = (id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    el.scrollIntoView({ behavior: "smooth", block: id.startsWith("profile-") ? "start" : "center" })
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) el.focus({ preventScroll: true })
    else if (el instanceof HTMLButtonElement) el.click()
}

const rowClass = "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start text-sm text-gray-700 transition hover:bg-neutral-100"

const Heading = ({ children }: { children: React.ReactNode }) => (
    <h3 className="px-3 pb-1 pt-4 text-xs font-semibold text-gray-500">{children}</h3>
)

/** Side panel for /profile: who you are, how complete your profile is, your numbers and shortcuts. */
const ProfilePanel = () => {
    const t = useT()
    const { user } = useAuth()
    const { contacts, pendingCount } = useContacts()
    const { chats, groups } = useConversations()

    const checklist = useMemo(
        () => [
            { id: "profile-photo", label: t("pp.todo.photo"), done: !!user?.image },
            { id: "username", label: t("pp.todo.username"), done: !!user?.username },
            { id: "role", label: t("pp.todo.role"), done: !!user?.role },
            { id: "bio", label: t("pp.todo.bio"), done: !!user?.bio },
            { id: "phone", label: t("pp.todo.phone"), done: !!user?.phone },
        ],
        [user?.image, user?.username, user?.role, user?.bio, user?.phone, t],
    )
    const doneCount = checklist.filter((item) => item.done).length
    const percent = Math.round((doneCount / checklist.length) * 100)
    const todo = checklist.filter((item) => !item.done)

    const stats = [
        { label: t("pp.stat.people"), value: contacts.length, href: "/users" },
        { label: t("pp.stat.chats"), value: chats.length, href: "/conversations" },
        { label: t("pp.stat.groups"), value: groups.length, href: "/groups" },
        { label: t("pp.stat.pending"), value: pendingCount, href: "/invite", highlight: pendingCount > 0 },
    ]

    return (
        <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-2 px-5 py-4">
                <div className="text-2xl font-bold text-neutral-800">{t("settings.profile.title")}</div>
                <DrawerToggle />
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
                {user && (
                    <div className="mx-2 flex items-center gap-3 rounded-xl border border-gray-200 p-3">
                        <Avatar className="h-12 w-12">
                            <AvatarImage src={user.image ?? "/user.png"} className="object-cover" />
                        </Avatar>
                        <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-gray-900">{user.name}</p>
                            <p className="truncate text-xs text-gray-500">{user.username ? `@${user.username}` : user.email}</p>
                            <p className="truncate text-xs text-gray-400">{t("pp.memberSince", { date: formatDate(user.createdAt, "MMM yyyy") })}</p>
                        </div>
                    </div>
                )}

                <Heading>{t("pp.jump")}</Heading>
                <button type="button" onClick={() => jumpTo("profile-top")} className={rowClass}>
                    <UserCircle className="h-4 w-4 text-gray-500" /> {t("pp.overview")}
                </button>
                <button type="button" onClick={() => jumpTo("profile-details")} className={rowClass}>
                    <IdCard className="h-4 w-4 text-gray-500" /> {t("pp.details")}
                </button>
                <button type="button" onClick={() => jumpTo("profile-account")} className={rowClass}>
                    <ShieldCheck className="h-4 w-4 text-gray-500" /> {t("pp.accountSecurity")}
                </button>

                <Heading>{t("pp.strength")}</Heading>
                <div className="mx-2 rounded-xl border border-gray-200 p-3">
                    <div className="flex items-baseline justify-between">
                        <p className="text-sm font-medium text-gray-900">{percent === 100 ? t("pp.complete") : t("pp.completeYours")}</p>
                        <p className="text-xs tabular-nums text-gray-500">{doneCount}/{checklist.length}</p>
                    </div>
                    <div
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={percent}
                        aria-label={t("pp.completeness")}
                        className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-100"
                    >
                        <div className={cn("h-full rounded-full transition-all", percent === 100 ? "bg-green-500" : "bg-sky-500")} style={{ width: `${percent}%` }} />
                    </div>
                    {todo.length > 0 ? (
                        <ul className="mt-2">
                            {todo.map((item) => (
                                <li key={item.id}>
                                    <button
                                        type="button"
                                        onClick={() => jumpTo(item.id)}
                                        className="flex w-full items-center gap-2 rounded-md px-1 py-1.5 text-start text-sm text-gray-600 transition hover:bg-neutral-100 hover:text-gray-900"
                                    >
                                        <Circle className="h-3.5 w-3.5 text-gray-300" />
                                        <span className="flex-1">{item.label}</span>
                                        <ChevronRight className="rtl-flip h-4 w-4 text-gray-400" />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-2 flex items-center gap-2 text-sm text-gray-600">
                            <Check className="h-4 w-4 text-green-600" /> {t("pp.seeEverything")}
                        </p>
                    )}
                </div>

                <Heading>{t("pp.activity")}</Heading>
                <div className="mx-2 grid grid-cols-2 gap-2">
                    {stats.map((stat) => (
                        <Link
                            key={stat.label}
                            href={stat.href}
                            className="rounded-xl border border-gray-200 p-3 transition hover:bg-neutral-50"
                        >
                            <p className={cn("text-xl font-semibold tabular-nums", stat.highlight ? "text-sky-600" : "text-gray-900")}>{stat.value}</p>
                            <p className="text-xs text-gray-500">{stat.label}</p>
                        </Link>
                    ))}
                </div>

                <Heading>{t("pp.shortcuts")}</Heading>
                <Link href="/invite" className={rowClass}>
                    <UserPlus className="h-4 w-4 text-gray-500" /> {t("pp.inviteFriend")}
                </Link>
                <Link href="/groups/new" className={rowClass}>
                    <UsersRound className="h-4 w-4 text-gray-500" /> {t("pp.createGroup")}
                </Link>
            </div>
        </div>
    )
}

export default ProfilePanel

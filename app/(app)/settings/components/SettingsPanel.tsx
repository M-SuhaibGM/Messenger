"use client"
import Link from "next/link"
import { Bell, ChevronRight, Languages, Palette, ShieldCheck, UsersRound } from "lucide-react"
import DrawerToggle from "@/components/shell/DrawerToggle"
import { Avatar, AvatarImage } from "@/components/ui/avatar"
import { useAuth } from "@/context/AuthContext"
import { useContacts } from "@/context/ContactsContext"
import useT from "@/hooks/useT"

const rowClass = "flex w-full items-center gap-3 rounded-lg px-3 py-3 text-start text-sm text-gray-700 transition hover:bg-neutral-100"

const jumpTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })

/** Side panel for /settings: a shortcut to Profile settings (its own page) and jump links to the sections. */
const SettingsPanel = () => {
    const t = useT()
    const { user } = useAuth()
    const { contacts } = useContacts()

    return (
        <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-2 px-5 py-4">
                <div className="text-2xl font-semibold text-neutral-800">{t("settings.title")}</div>
                <DrawerToggle />
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
                <Link
                    href="/profile"
                    className="mx-2 mb-3 flex items-center gap-3 rounded-xl border border-gray-200 p-3 transition hover:bg-neutral-100"
                >
                    <Avatar className="h-11 w-11">
                        <AvatarImage src={user?.image ?? "/user.png"} className="object-cover" />
                    </Avatar>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-gray-900">{t("settings.menu.profile")}</p>
                        <p className="truncate text-xs text-gray-500">{t("settings.menu.profileHint")}</p>
                    </div>
                    <ChevronRight className="rtl-flip h-4 w-4 shrink-0 text-gray-400" aria-hidden />
                </Link>

                <button type="button" onClick={() => jumpTo("appearance")} className={rowClass}>
                    <Palette className="h-4 w-4 text-gray-500" /> {t("settings.menu.appearance")}
                </button>
                <button type="button" onClick={() => jumpTo("notifications")} className={rowClass}>
                    <Bell className="h-4 w-4 text-gray-500" /> {t("settings.menu.notifications")}
                </button>
                <button type="button" onClick={() => jumpTo("language")} className={rowClass}>
                    <Languages className="h-4 w-4 text-gray-500" /> {t("settings.menu.language")}
                </button>
                <button type="button" onClick={() => jumpTo("security")} className={rowClass}>
                    <ShieldCheck className="h-4 w-4 text-gray-500" /> {t("settings.menu.password")}
                </button>
                <button type="button" onClick={() => jumpTo("contacts")} className={rowClass}>
                    <UsersRound className="h-4 w-4 text-gray-500" />
                    <span className="flex-1 text-start">{t("settings.menu.contacts")}</span>
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">{contacts.length}</span>
                </button>
            </div>
        </div>
    )
}

export default SettingsPanel

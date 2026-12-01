"use client"
import Link from "next/link"
import { ChevronRight } from "lucide-react"
import { Avatar, AvatarImage } from "@/components/ui/avatar"
import { useAuth } from "@/context/AuthContext"
import useT from "@/hooks/useT"
import AppearanceSection from "./components/AppearanceSection"
import ContactsSection from "./components/ContactsSection"
import LanguageSection from "./components/LanguageSection"
import NotificationsSection from "./components/NotificationsSection"
import PasswordSection from "./components/PasswordSection"

const SettingsPage = () => {
    const t = useT()
    const { user } = useAuth()

    return (
        <div className="h-full overflow-y-auto bg-gray-50 pb-24 lg:pb-8">
            <div className="mx-auto max-w-2xl space-y-6 px-4 sm:px-6">
                <header className="pt-6">
                    <h1 className="text-2xl font-semibold text-gray-900">{t("settings.title")}</h1>
                    <p className="mt-1 text-sm text-gray-500">{t("settings.subtitle")}</p>
                </header>

                <Link
                    href="/profile"
                    className="flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:bg-gray-50"
                >
                    <Avatar className="h-14 w-14">
                        <AvatarImage src={user?.image ?? "/user.png"} className="object-cover" />
                    </Avatar>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-base font-semibold text-gray-900">{user?.name || t("settings.profile.title")}</p>
                        <p className="text-sm text-gray-500">{t("settings.profile.desc")}</p>
                    </div>
                    <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-sky-600">
                        <span className="hidden sm:inline">{t("settings.profile.open")}</span>
                        <ChevronRight className="rtl-flip h-4 w-4" aria-hidden />
                    </span>
                </Link>

                <AppearanceSection />
                <NotificationsSection />
                <LanguageSection />
                <PasswordSection />
                <ContactsSection />
            </div>
        </div>
    )
}

export default SettingsPage

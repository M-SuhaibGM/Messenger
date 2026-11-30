"use client"
import { ReactNode, useEffect } from "react"
import { usePathname } from "next/navigation"
import clsx from "clsx"
import toast from "react-hot-toast"
import DesktopSidebar from "@/components/ui/DesktopSidebar"
import LoadingModel from "@/components/ui/LoadingModel"
import MobileSidebar from "@/components/ui/MobileSidebar"
import { ConversationsProvider } from "@/context/ConversationsContext"
import { ContactsProvider, useContacts } from "@/context/ContactsContext"
import { DrawerProvider } from "@/context/DrawerContext"
import useFetch from "@/hooks/useFetch"
import { t } from "@/lib/i18n"
import { conversationsApi, getErrorMessage } from "@/lib/api"
import MessageAlerts from "./MessageAlerts"
import SidePanel from "./SidePanel"

/**
 * Persistent layout for every signed-in page: app rail + collapsible side drawer + page content.
 * It lives in the `(app)` route-group layout, so it is NOT remounted when you change page; only
 * `children` changes. The animated loader shows once (refresh / right after login) while the
 * lists load, and each page shows its own skeleton while its data loads.
 */
const Shell = ({ children }: { children: ReactNode }) => {
    const pathname = usePathname()

    // Conversations load in parallel with the invite list (ContactsProvider).
    const { contacts, loading: contactsLoading } = useContacts()
    const { data: conversations, error: conversationsError, loading: conversationsLoading } = useFetch(conversationsApi.list)

    useEffect(() => {
        if (conversationsError) toast.error(getErrorMessage(conversationsError, t("conv.couldNotLoad")))
    }, [conversationsError])

    if (conversationsLoading || contactsLoading) return <LoadingModel />

    const kind = pathname.startsWith("/groups") ? "groups" : pathname.startsWith("/users") ? "users" : pathname.startsWith("/invite") ? "invite" : pathname.startsWith("/profile") ? "profile" : pathname.startsWith("/settings") ? "settings" : "conversations"
    // On phones the list is its own screen; everywhere else the page content takes over.
    const mobileList = pathname === "/conversations" || pathname === "/groups" || pathname === "/users" || pathname === "/invite"

    return (
        <ConversationsProvider initialItems={conversations ?? []}>
        <DrawerProvider>
            <MessageAlerts />
            {/* Pinned to the viewport so the document itself can never scroll (e.g. via scrollIntoView) and leave an empty band below the app. */}
            <div className="fixed inset-0 flex overflow-hidden">
                <DesktopSidebar />
                <SidePanel
                    kind={kind}
                    mobileVisible={mobileList}
                    users={contacts}
                />
                <main className={clsx("h-full min-w-0 flex-1 overflow-hidden",mobileList ? "hidden lg:block" : "block")}>
                    {children}
                </main>
            </div>
            <MobileSidebar />
        </DrawerProvider>
        </ConversationsProvider>
    )
}

const AppShell = ({ children }: { children: ReactNode }) => (
    <ContactsProvider>
        <Shell>{children}</Shell>
    </ContactsProvider>
)

export default AppShell

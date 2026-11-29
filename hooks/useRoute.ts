"use client"
import { usePathname } from "next/navigation";
import { useMemo } from "react";
import { HiChat } from "react-icons/hi"
import { HiCog6Tooth, HiUserGroup, HiUserPlus, HiUsers } from "react-icons/hi2"
import { useContacts } from "@/context/ContactsContext";
import useConversation from "./useConversation";
import useT from "./useT";

/** Main navigation items shown in the app rail. Add new sections here. */
const useRoute = () => {
    const pathname = usePathname();
    const { conversationId } = useConversation();
    const { pendingCount } = useContacts();
    const t = useT();

    const routes = useMemo(() => [
        {
            label: t('nav.chat'),
            href: '/conversations',
            icons: HiChat,
            active: pathname === '/conversations' || (!!conversationId && pathname.startsWith('/conversations')),
            badge: 0,
        }, {
            label: t('nav.groups'),
            href: '/groups',
            icons: HiUserGroup,
            active: pathname.startsWith('/groups'),
            badge: 0,
        }, {
            label: t('nav.people'),
            href: '/users',
            icons: HiUsers,
            active: pathname.startsWith('/users'),
            badge: 0,
        }, {
            label: t('nav.invite'),
            href: '/invite',
            icons: HiUserPlus,
            active: pathname.startsWith('/invite'),
            // Invites waiting for my answer.
            badge: pendingCount,
        }, {
            label: t('nav.settings'),
            href: '/settings',
            icons: HiCog6Tooth,
            active: pathname.startsWith('/settings'),
            badge: 0,
        }
    ], [pathname, conversationId, pendingCount, t])

    return routes
}
export default useRoute

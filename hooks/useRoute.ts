"use client"
import { usePathname } from "next/navigation";
import { useMemo } from "react";
import { HiChat } from "react-icons/hi"
import { HiUserGroup, HiUserPlus, HiUsers } from "react-icons/hi2"
import { useContacts } from "@/context/ContactsContext";
import useConversation from "./useConversation";

/** Main navigation items shown in the app rail. Add new sections here. */
const useRoute = () => {
    const pathname = usePathname();
    const { conversationId } = useConversation();
    const { pendingCount } = useContacts();

    const routes = useMemo(() => [
        {
            label: 'Chat',
            href: '/conversations',
            icons: HiChat,
            active: pathname === '/conversations' || (!!conversationId && pathname.startsWith('/conversations')),
            badge: 0,
        }, {
            label: 'Groups',
            href: '/groups',
            icons: HiUserGroup,
            active: pathname.startsWith('/groups'),
            badge: 0,
        }, {
            label: 'People',
            href: '/users',
            icons: HiUsers,
            active: pathname.startsWith('/users'),
            badge: 0,
        }, {
            label: 'Invite',
            href: '/invite',
            icons: HiUserPlus,
            active: pathname.startsWith('/invite'),
            // Invites waiting for my answer.
            badge: pendingCount,
        }
    ], [pathname, conversationId, pendingCount])

    return routes
}
export default useRoute

"use client"
import { usePathname } from "next/navigation";
import { useMemo } from "react";
import { HiChat } from "react-icons/hi"
import { HiUsers } from "react-icons/hi2"
import useConversation from "./useConversation";

/** Main navigation items shown in the app rail. Add new sections here. */
const useRoute = () => {
    const pathname = usePathname();
    const { conversationId } = useConversation();

    const routes = useMemo(() => [
        {
            label: 'Chat',
            href: '/conversations',
            icons: HiChat,
            active: pathname === '/conversations' || !!conversationId
        }, {
            label: 'Users',
            href: '/users',
            icons: HiUsers,
            active: pathname === '/users'
        }
    ], [pathname, conversationId])

    return routes
}
export default useRoute

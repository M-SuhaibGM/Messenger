"use client"
import clsx from "clsx"
import { useDrawer } from "@/context/DrawerContext"
import ConversationList from "@/app/(app)/conversations/component/ConversationList"
import UserList from "@/app/(app)/users/components/UserList"
import type { Contact, FullConversationType } from "@/types/index"
import ProfileCard from "./ProfileCard"

interface Props {
    kind: "conversations" | "users"
    /** On small screens the list is a full-screen page (only on /conversations and /users). */
    mobileVisible: boolean
    conversations: FullConversationType[]
    users: Contact[]
}

/**
 * The collapsible drawer next to the app rail. Both lists stay mounted (one is just hidden) so the
 * conversation list keeps receiving live socket updates while you look at People, and vice versa.
 */
const SidePanel = ({ kind, mobileVisible, conversations, users }: Props) => {
    const { open } = useDrawer()

    return (
        <aside
            id="side-panel"
            className={clsx(
                "shrink-0 overflow-hidden bg-white lg:block lg:transition-[width,visibility] lg:duration-300 lg:ease-in-out motion-reduce:transition-none",
                mobileVisible ? "block w-full" : "hidden",
                open ? "border-r lg:w-80" : "lg:invisible lg:w-0",
            )}
        >
            {/* Fixed inner width so the content slides instead of re-wrapping while the drawer animates. */}
            <div className="flex h-full w-full flex-col lg:w-80">
                <div className={clsx("min-h-0 flex-1", kind === "conversations" ? "block" : "hidden")}>
                    <ConversationList initialItems={conversations} user={users} />
                </div>
                <div className={clsx("min-h-0 flex-1", kind === "users" ? "block" : "hidden")}>
                    <UserList users={users} />
                </div>
                <ProfileCard />
            </div>
        </aside>
    )
}

export default SidePanel

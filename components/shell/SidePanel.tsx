"use client"
import clsx from "clsx"
import { useDrawer } from "@/context/DrawerContext"
import ConversationList from "@/app/(app)/conversations/component/ConversationList"
import InviteList from "@/app/(app)/invite/components/InviteList"
import GroupList from "@/app/(app)/groups/components/GroupList"
import ProfilePanel from "@/app/(app)/profile/components/ProfilePanel"
import SettingsPanel from "@/app/(app)/settings/components/SettingsPanel"
import UserList from "@/app/(app)/users/components/UserList"
import type { Contact } from "@/types/index"
import ProfileCard from "./ProfileCard"

interface Props {
    kind: "conversations" | "groups" | "users" | "invite" | "profile" | "settings"
    /** On small screens the list is a full-screen page (only on /conversations, /groups, /users and /invite). */
    mobileVisible: boolean
    users: Contact[]
}

/**
 * The collapsible drawer next to the app rail. All lists stay mounted (only one is visible) so the
 * conversation list keeps receiving live socket updates while you look at People or Invites.
 */
const SidePanel = ({ kind, mobileVisible, users }: Props) => {
    const { open } = useDrawer()

    return (
        <aside
            id="side-panel"
            className={clsx(
                "shrink-0 overflow-hidden bg-white lg:block lg:transition-[width,visibility] lg:duration-300 lg:ease-in-out motion-reduce:transition-none",
                mobileVisible ? "block w-full" : "hidden",
                open ? "border-e lg:w-80" : "lg:invisible lg:w-0",
            )}
        >
            {/* Fixed inner width so the content slides instead of re-wrapping while the drawer animates. */}
            <div className="flex h-full w-full flex-col lg:w-80">
                <div className={clsx("min-h-0 flex-1", kind === "conversations" ? "block" : "hidden")}>
                    <ConversationList />
                </div>
                <div className={clsx("min-h-0 flex-1", kind === "groups" ? "block" : "hidden")}>
                    <GroupList />
                </div>
                <div className={clsx("min-h-0 flex-1", kind === "users" ? "block" : "hidden")}>
                    <UserList users={users} />
                </div>
                <div className={clsx("min-h-0 flex-1", kind === "invite" ? "block" : "hidden")}>
                    <InviteList />
                </div>
                <div className={clsx("min-h-0 flex-1", kind === "profile" ? "block" : "hidden")}>
                    <ProfilePanel />
                </div>
                <div className={clsx("min-h-0 flex-1", kind === "settings" ? "block" : "hidden")}>
                    <SettingsPanel />
                </div>
                <ProfileCard />
            </div>
        </aside>
    )
}

export default SidePanel

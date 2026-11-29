import { formatDistanceToNow } from "date-fns"
import type { Invite } from "@/types/index"

export const ago = (iso: string) => formatDistanceToNow(new Date(iso), { addSuffix: true })

/** The other person of an invite, in one shape (`user` is null while an invited email has no account). */
export const personOf = (invite: Invite) => ({
    userId: invite.user?.id ?? null,
    name: invite.user?.name || invite.email,
    username: invite.user?.username ?? null,
    image: invite.user?.image ?? null,
    email: invite.email,
})

export interface InviteEntry {
    invite: Invite
    /** true = they invited me, false = I invited them. */
    incoming: boolean
    /** When the invite reached its current status; used to sort newest first. */
    at: string
}

const statusDate = (invite: Invite) =>
    (invite.status === "ACCEPTED" ? invite.acceptedAt : invite.status === "DECLINED" ? invite.declinedAt : null) ?? invite.createdAt

/** Received and sent invites merged into one list, newest first. */
export const toEntries = (received: Invite[], sent: Invite[]): InviteEntry[] =>
    [
        ...received.map((invite) => ({ invite, incoming: true, at: statusDate(invite) })),
        ...sent.map((invite) => ({ invite, incoming: false, at: statusDate(invite) })),
    ].sort((a, b) => b.at.localeCompare(a.at))

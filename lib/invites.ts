import type { Invite } from "@/types/index"

// Re-exported so existing imports keep working; it follows the app language (see lib/dates.ts).
export { ago } from "@/lib/dates"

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

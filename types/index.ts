// Shapes returned by the backend API (dates arrive as ISO strings; password is never sent).

export interface User {
    id: string
    name: string | null
    email: string | null
    emailVerified: string | null
    image: string | null
    /** Unique handle, e.g. "ali.khan". Null until the user picks one. */
    username: string | null
    /** Free-text job title / role. Visible to people in the user's invite list. */
    role: string | null
    /** Short "about" sentence (max 140 chars). Visible to people in the user's invite list. */
    bio: string | null
    /** Private: the API only sends it to the account owner. */
    phone?: string | null
    createdAt: string
    updatedAt: string
}

/** A person in my invite list. `connectedAt` is when the invite between us was accepted. */
export interface Contact extends User {
    connectedAt: string
}

export type InviteStatus = "PENDING" | "ACCEPTED" | "DECLINED"

/** `user` is the other person: the sender for received invites, the invitee for sent ones (null if they have no account yet). */
export interface Invite {
    id: string
    status: InviteStatus
    email: string
    createdAt: string
    acceptedAt: string | null
    /** When the invitee declined (status DECLINED). */
    declinedAt: string | null
    user: User | null
}

/** How I stand with a person found by username search. */
export type Relation = "none" | "connected" | "invited" | "invited_you" | "declined_you" | "declined_by_them"

/** Public card returned by username search (never contains an email). */
export interface UserSearchResult {
    id: string
    name: string | null
    username: string
    image: string | null
    role: string | null
    relation: Relation
}

/** Who an invite goes to: an email address, or the unique username of an existing user. */
export type InviteTarget = { email: string } | { username: string }

export interface InviteLists {
    received: Invite[]
    sent: Invite[]
}

/** One person's emoji reaction on a message (each person has at most one per message). */
export interface Reaction {
    userId: string
    emoji: string
}

/** The part of a quoted message that is needed to draw the reply preview. */
export interface ReplyPreview {
    id: string
    body: string | null
    image: string | null
    deletedAt: string | null
    senderId: string
}

export interface Message {
    id: string
    createdAt: string
    body: string | null
    image: string | null
    /** Documents only (their URL is in `image`): the original name and size in bytes. */
    fileName?: string | null
    fileSize?: number | null
    /** Voice messages only (their URL is in `image`): length in seconds. */
    duration?: number | null
    /** Set when the text was edited. */
    editedAt: string | null
    /** Set when the sender deleted it for everyone (body and image are empty then). */
    deletedAt: string | null
    reactions: Reaction[]
    replyToId: string | null
    replyTo?: ReplyPreview | null
    seenIds: string[]
    conversationId: string
    senderId: string
}

/** The newest reaction of a chat, with a copy of the message it is on (shown in the chat list). */
export interface ReactionActivity {
    messageId: string
    userId: string
    emoji: string
    at: string
    body: string | null
    image: string | null
}

export interface Conversation {
    id: string
    createdAt: string
    lastMessageAt: string
    name: string | null
    description?: string | null
    /** Group photo. Null / missing: show a collage of the first members. */
    image?: string | null
    Creater: string | null
    /** The group's admins. Empty / missing on older groups: the admins are the members named `Creater` (see `isGroupAdmin`). */
    adminIds?: string[]
    isGroup: boolean | null
    userIds: string[]
    /** Null / missing when nobody reacted yet or the reaction was removed. */
    lastReaction?: ReactionActivity | null
}

export type FullMessageType = Message & {
    sender: User,
}
export type FullConversationType = Conversation & {
    users: User[],
    messages: FullMessageType[],
}

/** `conversation:update`: what changed in a group (merged into the conversation everywhere). */
export type GroupUpdate = Pick<Conversation, 'id' | 'name' | 'description' | 'image' | 'adminIds'> & { users: User[] }

export interface AuthResponse {
    user: User
    accessToken: string
    refreshToken: string
    expiresIn: number
}

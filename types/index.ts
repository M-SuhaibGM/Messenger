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
    /** Private: the API only sends it to the account owner. */
    phone?: string | null
    createdAt: string
    updatedAt: string
}

/** A person in my invite list. `connectedAt` is when the invite between us was accepted. */
export interface Contact extends User {
    connectedAt: string
}

export type InviteStatus = "PENDING" | "ACCEPTED"

/** `user` is the other person: the sender for received invites, the invitee for sent ones (null if they have no account yet). */
export interface Invite {
    id: string
    status: InviteStatus
    email: string
    createdAt: string
    acceptedAt: string | null
    user: User | null
}

export interface InviteLists {
    received: Invite[]
    sent: Invite[]
}

export interface Message {
    id: string
    createdAt: string
    body: string | null
    image: string | null
    seenIds: string[]
    conversationId: string
    senderId: string
}

export interface Conversation {
    id: string
    createdAt: string
    lastMessageAt: string
    name: string | null
    Creater: string | null
    isGroup: boolean | null
    userIds: string[]
}

export type FullMessageType = Message & {
    sender: User,
    seen: User[],
}
export type FullConversationType = Conversation & {
    users: User[],
    messages: FullMessageType[],
}

export interface AuthResponse {
    user: User
    accessToken: string
    refreshToken: string
    expiresIn: number
}

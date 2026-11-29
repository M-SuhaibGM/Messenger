// Shapes returned by the backend API (dates arrive as ISO strings; password is never sent).

export interface User {
    id: string
    name: string | null
    email: string | null
    emailVerified: string | null
    image: string | null
    createdAt: string
    updatedAt: string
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

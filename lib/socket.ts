import { io, Socket } from 'socket.io-client'
import { API_URL, refreshSession } from './api'
import { tokenStore } from './tokenStore'
import type { FullMessageType } from '@/types/index'

/**
 * One Socket.IO connection per signed-in user. The access token is sent in the
 * handshake; the server joins this socket to its user + conversation rooms.
 */
let socket: Socket | null = null

export function connectSocket(): Socket {
    if (socket) {
        if (!socket.connected && !socket.active) socket.connect()
        return socket
    }

    socket = io(API_URL, {
        // Called on every (re)connect attempt, so a refreshed token is always used.
        auth: (cb) => cb({ token: tokenStore.getAccess() }),
        transports: ['websocket', 'polling'],
        reconnectionDelayMax: 5000,
    })

    // Rejected by the server's auth middleware: refresh the token, then try again.
    socket.on('connect_error', async (err) => {
        if (err.message === 'TOKEN_EXPIRED' || err.message === 'UNAUTHORIZED') {
            try {
                if (await refreshSession()) socket?.connect()
            } catch {
                /* offline: socket.io keeps retrying on its own for other errors */
            }
        }
    })

    return socket
}

export const getSocket = () => socket

export function disconnectSocket() {
    socket?.removeAllListeners()
    socket?.disconnect()
    socket = null
}

type Ack<T> = { ok: true; message?: T } | { ok: false; error: string }

/** Send a chat message over the socket; resolves with the saved message (acknowledged by the server). */
export async function sendMessage(input: { conversationId: string; body?: string; image?: string }) {
    const s = socket
    if (!s?.connected) throw new Error('Not connected. Reconnecting…')
    const res = (await s.timeout(15_000).emitWithAck('message:send', input)) as Ack<FullMessageType>
    if (!res.ok) throw new Error(res.error)
    return res.message as FullMessageType
}

/** Mark the newest message of a conversation as seen (fire and forget). */
export function markSeen(conversationId: string) {
    socket?.emit('conversation:seen', { conversationId })
}

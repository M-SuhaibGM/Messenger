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

/** Emit an event and wait for the server's acknowledgement. */
async function emitAck<T>(event: string, payload: unknown): Promise<T> {
    const s = socket
    if (!s?.connected) throw new Error('Not connected. Reconnecting…')
    const res = (await s.timeout(15_000).emitWithAck(event, payload)) as Ack<T>
    if (!res.ok) throw new Error(res.error)
    return res.message as T
}

const DEBUG_LATENCY = process.env.NEXT_PUBLIC_DEBUG_LATENCY === 'true'
const acks: number[] = []

/** Send a chat message over the socket; resolves with the saved message (acknowledged by the server). */
export async function sendMessage(input: { conversationId: string; body?: string; image?: string; fileName?: string; fileSize?: number; duration?: number; replyToId?: string }) {
    const t0 = performance.now()
    const message = await emitAck<FullMessageType>('message:send', input)
    if (DEBUG_LATENCY) {
        const ms = performance.now() - t0
        console.log(`[latency] send→ack ${ms.toFixed(1)} ms`)
        acks.push(ms)
        if (acks.length === 20) {
            const s = acks.sort((a, b) => a - b)
            console.log(`[latency] last 20 send→ack: p50=${s[10].toFixed(1)} p95=${s[19].toFixed(1)} ms`)
            acks.length = 0
        }
    }
    return message
}

/** Set / change my reaction on a message. `null` removes it; sending the emoji I already have removes it too. */
export const reactToMessage = (messageId: string, emoji: string | null) =>
    emitAck<FullMessageType>('message:react', { messageId, emoji })

/** Change the text of one of my messages. */
export const editMessage = (messageId: string, body: string) =>
    emitAck<FullMessageType>('message:edit', { messageId, body })

/** Delete one of my messages for everyone. */
export const deleteMessage = (messageId: string) =>
    emitAck<FullMessageType>('message:delete', { messageId })

/** Mark the newest message of a conversation as seen (fire and forget). */
export function markSeen(conversationId: string) {
    socket?.emit('conversation:seen', { conversationId })
}

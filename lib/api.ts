import axios, { AxiosError, AxiosRequestConfig } from 'axios'
import { tokenStore } from './tokenStore'
import { t } from './i18n'
import type { AuthResponse, Contact, FullConversationType, FullMessageType, Invite, InviteLists, InviteTarget, User, UserSearchResult } from '@/types/index'

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000').replace(/\/$/, '')

declare module 'axios' {
    interface AxiosRequestConfig {
        /** Don't attach the token / don't try to refresh on 401 (used by auth endpoints). */
        skipAuth?: boolean
        _retried?: boolean
    }
}

/**
 * The single HTTP client for the whole app.
 *  - prefixes every call with the backend URL
 *  - attaches `Authorization: Bearer <accessToken>`
 *  - on 401 transparently refreshes the token once (all concurrent requests share one refresh) and retries
 *  - if the session cannot be refreshed, clears it and fires `auth:logout`
 */
const http = axios.create({
    baseURL: `${API_URL}/api`,
    timeout: 60_000, // generous: a sleeping free-tier backend can take a while to wake up
})

export const AUTH_LOGOUT_EVENT = 'auth:logout'

// ---------- token refresh (single-flight) ----------
let refreshing: Promise<AuthResponse | null> | null = null

/** Exchanges the stored refresh token for a new pair. Resolves null if the session is gone. Rejects on network errors. */
export function refreshSession(): Promise<AuthResponse | null> {
    if (refreshing) return refreshing

    const refreshToken = tokenStore.getRefresh()
    if (!refreshToken) return Promise.resolve(null)

    refreshing = http
        .post<AuthResponse>('/auth/refresh', { refreshToken }, { skipAuth: true })
        .then((res) => {
            tokenStore.setAccess(res.data.accessToken)
            tokenStore.setRefresh(res.data.refreshToken)
            return res.data
        })
        .catch((err: AxiosError) => {
            // 4xx = the server says this session is dead. Network/5xx = don't log the user out.
            if (err.response && err.response.status < 500) {
                tokenStore.clear()
                window.dispatchEvent(new Event(AUTH_LOGOUT_EVENT))
                return null
            }
            throw err
        })
        .finally(() => {
            refreshing = null
        })

    return refreshing
}

http.interceptors.request.use((config) => {
    const token = tokenStore.getAccess()
    if (token && !config.skipAuth) config.headers.Authorization = `Bearer ${token}`
    return config
})

http.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
        const config = error.config as AxiosRequestConfig | undefined
        if (error.response?.status === 401 && config && !config.skipAuth && !config._retried) {
            config._retried = true
            const session = await refreshSession()
            if (session) {
                config.headers = { ...config.headers, Authorization: `Bearer ${session.accessToken}` } as never
                return http(config)
            }
        }
        return Promise.reject(error)
    },
)

/** Pull a human-readable message out of any thrown error. */
/** Messages the server sends are English; the fallbacks below follow the app language. */
export function getErrorMessage(error: unknown, fallback?: string) {
    if (axios.isAxiosError(error)) {
        if (error.response?.data?.message) return String(error.response.data.message)
        if (!error.response) return t('common.cannotReach')
    }
    return fallback ?? t('common.somethingWrong')
}

const data = <T,>(p: Promise<{ data: T }>) => p.then((r) => r.data)

// ---------- endpoints ----------
export const authApi = {
    login: (body: { email: string; password: string }) =>
        data(http.post<AuthResponse>('/auth/login', body, { skipAuth: true })),
    register: (body: { name: string; email: string; password: string }) =>
        data(http.post<AuthResponse>('/auth/register', body, { skipAuth: true })),
    google: (credential: string) =>
        data(http.post<AuthResponse>('/auth/google', { credential }, { skipAuth: true })),
    forgotPassword: (email: string) =>
        data(http.post<{ message: string }>('/auth/forgot-password', { email }, { skipAuth: true })),
    resetPassword: (body: { token: string; password: string }) =>
        data(http.post<{ message: string }>('/auth/reset-password', body, { skipAuth: true })),
    /** Other devices are signed out; this one (identified by its refresh token) stays signed in. */
    changePassword: (body: { currentPassword: string; newPassword: string; refreshToken: string | null }) =>
        data(http.post<{ ok: true }>('/auth/change-password', { ...body, refreshToken: body.refreshToken ?? undefined })),
    logout: (refreshToken: string | null) =>
        http.post('/auth/logout', { refreshToken }, { skipAuth: true }).catch(() => undefined),
}

export const usersApi = {
    /** My invite list (people whose invite was accepted). */
    list: () => data(http.get<Contact[]>('/users')),
    updateMe: (body: { name?: string; image?: string; username?: string; role?: string | null; bio?: string | null; phone?: string | null }) =>
        data(http.patch<User>('/users/me', body)),
    /** Find people by (the start of) their unique username. Needs at least 2 characters. */
    search: (q: string, signal?: AbortSignal) =>
        data(http.get<UserSearchResult[]>('/users/search', { params: { q }, signal })),
    usernameAvailable: (username: string) =>
        data(http.get<{ available: boolean; reason?: string }>('/users/username-available', { params: { username } })),
    /** Whether the account signs in with a password (false for Google-only accounts). */
    security: () => data(http.get<{ hasPassword: boolean }>('/users/me/security')),
    /** Permanently deletes the signed-in account. */
    removeMe: () => data(http.delete<{ ok: true }>('/users/me')),
}

export const invitesApi = {
    list: () => data(http.get<InviteLists>('/invites')),
    send: (target: InviteTarget) => data(http.post<Invite>('/invites', target)),
    accept: (id: string) => data(http.post<Invite>(`/invites/${id}/accept`)),
    /** Decline (received: kept as DECLINED) or cancel (sent: deleted) a pending invite. */
    remove: (id: string) => data(http.delete<{ ok: true }>(`/invites/${id}`)),
}

export const conversationsApi = {
    list: () => data(http.get<FullConversationType[]>('/conversations')),
    get: (id: string) => data(http.get<FullConversationType>(`/conversations/${id}`)),
    createDirect: (userId: string) => data(http.post<FullConversationType>('/conversations', { userId })),
    createGroup: (body: { name: string; members: string[] }) =>
        data(http.post<FullConversationType>('/conversations', { isGroup: true, ...body })),
    clear: (id: string) => data(http.delete<{ ok: true }>(`/conversations/${id}/messages`)),
    messages: (id: string, params?: { before?: string; limit?: number }) =>
        data(http.get<{ messages: FullMessageType[]; hasMore: boolean }>(`/conversations/${id}/messages`, { params })),
}

export const uploadApi = {
    /** Uploads an image to the backend (-> Cloudinary) and returns its public https URL. */
    image: async (file: File) => {
        const form = new FormData()
        form.append('file', file)
        const res = await http.post<{ url: string }>('/upload', form)
        return res.data.url
    },
    /**
     * Uploads a chat photo or video straight to Cloudinary with parameters signed by the backend
     * (the file never passes through our server). Reports progress (0-100). Pass an AbortSignal to cancel.
     */
    direct: async (file: File, kind: 'image' | 'video', opts: { onProgress?: (percent: number) => void; signal?: AbortSignal } = {}) => {
        const sign = (await http.get<{ cloudName: string; apiKey: string; timestamp: number; signature: string; folder: string; allowed_formats: string }>('/upload/sign', { params: { kind }, signal: opts.signal })).data
        const form = new FormData()
        form.append('file', file)
        for (const key of ['apiKey', 'timestamp', 'signature', 'folder', 'allowed_formats'] as const) form.append(key === 'apiKey' ? 'api_key' : key, String(sign[key]))
        return new Promise<{ url: string }>((resolve, reject) => {
            const xhr = new XMLHttpRequest()
            xhr.open('POST', `https://api.cloudinary.com/v1_1/${sign.cloudName}/${kind}/upload`)
            xhr.timeout = 5 * 60_000
            let last = -1
            xhr.upload.onprogress = (e) => {
                if (!e.lengthComputable || !opts.onProgress) return
                const percent = Math.min(100, Math.floor((e.loaded / e.total) * 100))
                if (percent !== last) {
                    last = percent
                    opts.onProgress(percent)
                }
            }
            xhr.onload = () => {
                let body: { secure_url?: string; error?: { message?: string } } = {}
                try { body = JSON.parse(xhr.responseText) } catch { /* not JSON */ }
                if (xhr.status >= 200 && xhr.status < 300 && body.secure_url) resolve({ url: body.secure_url })
                else reject(new Error(body.error?.message ?? ''))
            }
            xhr.onerror = xhr.ontimeout = () => reject(new Error(''))
            opts.signal?.addEventListener('abort', () => { xhr.abort(); reject(new DOMException('Aborted', 'AbortError')) })
            xhr.send(form)
        })
    },
    /**
     * Uploads a chat photo, video or document through the backend and reports progress (0-100). Pass an AbortSignal to cancel.
     * The long timeout covers a 20 MB video on a slow connection.
     */
    media: async (file: File, opts: { onProgress?: (percent: number) => void; signal?: AbortSignal } = {}) => {
        const form = new FormData()
        form.append('file', file)
        let last = -1
        const res = await http.post<{ url: string; type: 'image' | 'video' }>('/upload', form, {
            signal: opts.signal,
            timeout: 5 * 60_000,
            onUploadProgress: (e) => {
                if (!e.total || !opts.onProgress) return
                // Only report whole-percent changes so the UI isn't re-rendered for every chunk.
                const percent = Math.min(100, Math.floor((e.loaded / e.total) * 100))
                if (percent !== last) {
                    last = percent
                    opts.onProgress(percent)
                }
            },
        })
        return res.data
    },
}

export const pushApi = {
    /** The server's public Web Push key. `enabled` is false when the server has no VAPID keys. */
    key: () => data(http.get<{ enabled: boolean; publicKey: string | null }>('/push/key')),
    subscribe: (body: { endpoint: string; keys: { p256dh: string; auth: string }; preview: boolean }) =>
        data(http.post<{ ok: true }>('/push/subscribe', body)),
    unsubscribe: (endpoint: string) => data(http.post<{ ok: true }>('/push/unsubscribe', { endpoint })),
}

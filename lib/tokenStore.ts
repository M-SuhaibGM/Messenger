// Access token: memory only (gone on reload, re-created from the refresh token).
// Refresh token: localStorage, so the session survives reloads and works across
// different domains (Vercel frontend + Render backend) without third-party cookies.
const REFRESH_KEY = 'messenger.refreshToken'

// Non-secret "a session probably exists" hint for middleware.ts, which cannot read localStorage.
export const SESSION_COOKIE = 'messenger.session'
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30

let accessToken: string | null = null

export const tokenStore = {
    getAccess: () => accessToken,
    setAccess: (token: string | null) => {
        accessToken = token
    },
    getRefresh: (): string | null =>
        typeof window === 'undefined' ? null : window.localStorage.getItem(REFRESH_KEY),
    setRefresh: (token: string) => {
        window.localStorage.setItem(REFRESH_KEY, token)
        document.cookie = `${SESSION_COOKIE}=1; path=/; max-age=${COOKIE_MAX_AGE}; samesite=lax`
    },
    clear: () => {
        accessToken = null
        if (typeof window !== 'undefined') {
            window.localStorage.removeItem(REFRESH_KEY)
            document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0`
        }
    },
    refreshKey: REFRESH_KEY,
}

// Access token: memory only (gone on reload, re-created from the refresh token).
// Refresh token: localStorage, so the session survives reloads and works across
// different domains (Vercel frontend + Render backend) without third-party cookies.
const REFRESH_KEY = 'messenger.refreshToken'

let accessToken: string | null = null

export const tokenStore = {
    getAccess: () => accessToken,
    setAccess: (token: string | null) => {
        accessToken = token
    },
    getRefresh: (): string | null =>
        typeof window === 'undefined' ? null : window.localStorage.getItem(REFRESH_KEY),
    setRefresh: (token: string) => window.localStorage.setItem(REFRESH_KEY, token),
    clear: () => {
        accessToken = null
        if (typeof window !== 'undefined') window.localStorage.removeItem(REFRESH_KEY)
    },
    refreshKey: REFRESH_KEY,
}

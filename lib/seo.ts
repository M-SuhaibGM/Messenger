export const SITE_NAME = "Messenger"
export const SITE_DESCRIPTION =
  "Messenger is a fast, real-time chat app. Send messages and photos, create group chats and see who's online, all in one place."

/** Absolute site origin, no trailing slash. Set NEXT_PUBLIC_SITE_URL in production. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
  "http://localhost:3000"
).replace(/\/$/, "")

# CLAUDE.md

Realtime messenger: a Next.js frontend (this repo, deployed on Vercel) and an Express + Socket.IO backend in `backend/` (deployed on Render in Docker).

**`backend/` is a separate git repository** (it has its own `.git`, and the root `.gitignore` lists `backend/`). Commits in the root repo never include backend changes, and the reverse is also true. Check which repo a change belongs to before committing.

## Rules

- **Minimal code.** Write the smallest change that solves the task. Don't add abstractions, helpers, options, or error handling for cases that can't happen. Don't refactor, reformat, or rename code you weren't asked to touch.
- **No new dependencies without asking.** This applies to both `package.json` files (root and `backend/`). If a task seems to need a package, say why and ask first. Prefer what is already installed (axios, zustand, zod, date-fns, radix, lucide).
- **Explain before applying.** Before editing, say what you will change, in which files, and why. Wait for a go-ahead on anything non-trivial. After applying, give a short summary of what changed.
- Never read, print, or commit `.env` / `.env.local` / `backend/.env`. They contain secrets. Use the `.env.example` files as the reference.
- Don't commit or push unless asked.

## Stack

| Part | Tech |
| --- | --- |
| Frontend (`/`) | Next.js 14.2 App Router, React 18, TypeScript (strict), Tailwind 3 + shadcn-style components (Radix, `class-variance-authority`, `lucide-react`), Zustand, react-hook-form, axios, `socket.io-client`, `react-hot-toast`, `@react-oauth/google`. Client-rendered: all data comes from the backend, not from Next API routes. |
| Backend (`backend/`) | Node >= 20, Express 5, Socket.IO 4, Prisma 6, zod, JWT (`jsonwebtoken`), bcryptjs, helmet, express-rate-limit, multer + Cloudinary (uploads), nodemailer (reset emails), `web-push` (Web Push). TypeScript, run with `tsx` in dev, compiled with `tsc` for production. |
| Database | **MongoDB** (Atlas) through **Prisma** (`backend/prisma/schema.prisma`). Mongo needs a replica set. Atlas has one. For local Mongo, run it with `--replSet rs0`. |
| Other services | Cloudinary (images/videos), Google Identity Services (sign-in), SMTP (password reset), Web Push with VAPID keys. |

i18n: English and Urdu in `lib/i18n/` (`en.ts`, `ur.ts`, helper `t()` / `useT`). Add UI strings to both files.

## Commands

```bash
# frontend (http://localhost:3000)
npm run dev | build | start | lint

# backend (http://localhost:4000), run from backend/
npm run dev          # prisma generate + tsx watch
npm run build        # prisma generate + tsc
npm run db:push      # sync schema/indexes to MongoDB (no migrations on Mongo)
npm run typecheck
```

There is no test suite. Check changes with `npm run lint` and `npx tsc --noEmit` (frontend), and `npm run typecheck` (backend).

## Folder structure

```
/ (frontend)
├─ app/
│  ├─ (site)/            public pages: login (auth), register, forgot-password, reset-password
│  ├─ (app)/             signed-in pages, wrapped by (app)/layout.tsx (AuthGuard + providers + AppShell)
│  │  ├─ conversations/  1:1 chat list + [conversationId]/ (components: Body, Form, MessageBox, MessageInput, Header, media/emoji/profile)
│  │  ├─ groups/         group list, /new, [conversationId]/
│  │  ├─ users/ invite/ profile/ settings/
│  ├─ layout.tsx, manifest.ts, sitemap.ts, robots.ts, opengraph-image.tsx
├─ components/
│  ├─ ui/                shadcn primitives + app widgets (Avataar, AuthGuard, sidebars, ActiveStatus, PrefsSync)
│  ├─ shell/             AppShell, SidePanel, MessageAlerts (sound + notifications), ProfileCard
│  └─ skeletons/         loading skeletons
├─ context/              AuthContext, ConversationsContext, ContactsContext, DrawerContext, ToastaerContext
├─ hooks/                useOutbox, useComposer (Zustand stores), useActiveChannel/useActiveList (presence), usePrefs, useFetch, ...
├─ lib/
│  ├─ api.ts             the only HTTP client (axios, token attach, single-flight refresh on 401)
│  ├─ socket.ts          the only Socket.IO client + emit helpers (sendMessage, reactToMessage, editMessage, deleteMessage, markSeen)
│  ├─ outgoing.ts        optimistic sending (sendText, sendMedia, retry, discard)
│  ├─ tokenStore.ts      access token (memory) + refresh token (localStorage)
│  ├─ notifications.ts   Notification API + Web Push subscription
│  ├─ i18n/, chat.ts, media.ts, prefs.ts, sound.ts, theme.ts, ...
├─ public/sw.js          service worker: shows Web Push notifications, focuses/opens the chat on click
├─ types/index.ts        shared types (FullMessageType, FullConversationType, ...)
└─ backend/              separate repo, see below

backend/
├─ prisma/schema.prisma  User, Invite, RefreshToken, Conversation, Message, PushSubscription
└─ src/
   ├─ index.ts, app.ts   bootstrap: HTTP server + Express (helmet, CORS, rate limit) + Socket.IO
   ├─ config/env.ts      zod-validated env (the server exits on invalid config)
   ├─ routes/            REST under /api: auth, users, invites, conversations, upload, push
   ├─ services/          business logic: messages, auth, invites, account
   ├─ socket/index.ts    handshake auth, rooms, presence, message:* / conversation:* handlers
   ├─ socket/io.ts       getIO() + emit helpers, used by services and routes without circular imports
   ├─ middleware/        auth, validate (zod), rateLimit, error
   └─ lib/               prisma (messageInclude, publicUser), tokens, push, mailer, cloudinary, keepAlive
```

Path alias: `@/*` points to the repo root. The root `tsconfig.json` excludes `backend/`.

## How a message flows (send to receive)

**Send (frontend)**
1. `Form.tsx` `onSubmit` calls `sendText(...)` from `lib/outgoing.ts`. For photos or videos it calls `sendMedia(...)` after the user confirms the preview.
2. `outgoing.ts` creates an optimistic message with id `temp-<ts>-<rand>` and puts it in the Zustand store `useOutbox` as `pending` with status `sending`. It shows up in the chat immediately. For media it first uploads the file to `POST /api/upload` (Cloudinary) and keeps the returned URL, so a retry doesn't upload again.
3. `lib/socket.ts` `sendMessage()` emits `message:send` with `{ conversationId, body?, image?, replyToId? }` and waits for the ack (15 s timeout) via `emitWithAck`.

**Server**
4. `socket/index.ts` runs the handler: zod `sendSchema` validation, a per-socket rate limit (15 per 10 s), and a membership check (`socket.rooms.has("conv:<id>")`).
5. `services/messages.ts` `createMessage` saves the message in MongoDB (sender is already marked as `seen`) and loads it with `messageInclude`.
6. It emits `message:new` to the `conv:<conversationId>` room. This includes the sender's own sockets, so every tab and device gets the message.
7. In the background (not awaited): it updates `Conversation.lastMessageAt`, and `notifyOthers` sends Web Push to the other members' saved `PushSubscription`s. Subscriptions that return 404 or 410 are deleted.
8. The handler acks `{ ok: true, message }` to the sender.

**Receive (frontend)**: three listeners handle `message:new`.
- `ConversationsContext` moves that conversation to the top of the list and sets its preview.
- `Body.tsx` (open chat only) appends the message, deduplicated by id. If the sender is me, it calls `useOutbox.dropMatching` to remove the optimistic copy. Otherwise it calls `markSeen`, which emits `conversation:seen`.
- `MessageAlerts` (not for my own messages) plays the sound and shows a browser notification when the tab is hidden and Web Push isn't active. `public/sw.js` shows the push notification when the site is closed, unless a window is visible.

**Confirm**: the ack resolves `sendMessage`, and `useOutbox.resolve` swaps the `temp-` message for the real one. On failure the message stays as "not sent" and can be retried or removed (`retryOutgoing`, `discardOutgoing`). Whichever of the echo and the ack arrives first, the duplicate is dropped by id or by `dropMatching`.

**Seen / edit / react / delete**
- `conversation:seen` makes the server connect the user to the newest message's `seen` list and emit `message:update`.
- `message:edit`, `message:react` and `message:delete` follow the same path as send (validate, DB, emit `message:update` to the room). Reactions also update `Conversation.lastReaction` and emit `conversation:reaction`.

**Reconnect**: `Body.tsx` reloads the latest page via `GET /api/conversations/:id/messages` and merges it by id, in case events were missed.

**Rooms and auth**
- On socket connect, the handshake token (access JWT) is verified and the socket joins `user:<id>` plus `conv:<id>` for every conversation the user is in.
- New conversations call `joinUsersToConversation`, so live sockets get events at once.
- On `TOKEN_EXPIRED` or `UNAUTHORIZED`, the client refreshes the session and reconnects.
- Presence (`presence:list|online|offline`) lives in an in-memory map, so **the backend must run as a single instance** (see `backend/README.md` > Scaling note).

**Auth**: access JWT (15 min, memory only) + rotating opaque refresh token (30 days, stored hashed, kept in `localStorage`). Users can only chat with people whose invite was accepted (the "invite list").

## Environment variables

Real values live in untracked `.env` files. Use the `.env.example` files as the reference and don't edit or print the real ones.

**Frontend** (`.env.local`, or Vercel project settings; `NEXT_PUBLIC_*` is embedded in the browser bundle, so no secrets)

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Backend base URL for REST and the socket (no trailing slash). Default `http://localhost:4000`. |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google OAuth Web client ID. Must equal the backend's `GOOGLE_CLIENT_ID`. Empty hides the Google button. |
| `NEXT_PUBLIC_SITE_URL` | Public site origin for canonical URLs, sitemap, robots and Open Graph. Falls back to `VERCEL_PROJECT_PRODUCTION_URL`. |

**Backend** (`backend/.env`, or Render dashboard; validated in `backend/src/config/env.ts`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | MongoDB connection string |
| `ACCESS_TOKEN_SECRET` | yes (min 32 chars) | Signs access JWTs |
| `NODE_ENV`, `PORT` | no | Defaults `development`, `4000` (Render injects `PORT`) |
| `CLIENT_URLS` | no | Comma-separated allowed origins for CORS and Socket.IO. Default `http://localhost:3000` |
| `ACCESS_TOKEN_TTL_SECONDS`, `REFRESH_TOKEN_TTL_DAYS` | no | Defaults 900 and 30 |
| `GOOGLE_CLIENT_ID` | no | Verifies Google ID tokens |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | no | Password-reset email. Without `SMTP_HOST` the link is only logged. |
| `FRONTEND_URL`, `RESET_TOKEN_TTL_MINUTES` | no | Reset-link base URL (defaults to the first `CLIENT_URLS`) and its lifetime (30) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | no | Uploads. `/api/upload` returns 503 if unset. |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | no | Web Push. Both keys are needed or push is disabled. Never rotate them, because every saved subscription would break. |
| `KEEP_ALIVE_ENABLED`, `KEEP_ALIVE_URL`, `KEEP_ALIVE_INTERVAL_MINUTES` | no | Self-ping to keep Render's free tier awake (`RENDER_EXTERNAL_URL` is automatic) |

**Stale file:** the root `.env` contains `NEXTAUTH_*`, `PUSHER_*`, `GOOGLE_CLIENT_SECRET`, `DATABASE_URL` and `NEXT_PUBLIC_APP_URL`. No frontend code reads any of them. They come from an older NextAuth/Pusher/Prisma version of this app. Ignore them, and don't build on them.

## Conventions

- All HTTP goes through `lib/api.ts` and all realtime through `lib/socket.ts`. Don't call `axios` or `io()` anywhere else.
- Every message payload is built with `messageInclude` on the backend and typed as `FullMessageType` in `types/index.ts`. Keep them in sync when you change one.
- Socket handlers on the backend are wrapped with `handle(fn, parse)`, which does zod validation and returns `{ ok, message | error }` acks. New events should follow the same pattern.
- A new socket listener must be removed in the `useEffect` cleanup (`socket.off`).
- The `README.md` files and `backend/README.md` hold the REST API and socket event tables. Update them when the API changes.

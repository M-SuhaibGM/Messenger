# Messenger

Realtime chat app.

| Part        | Tech                                                        | Deploy  |
| ----------- | ----------------------------------------------------------- | ------- |
| `/` (this)  | Next.js 14 (client-rendered), Tailwind, Socket.IO client    | Vercel  |
| `/backend`  | Express, Socket.IO, Prisma + MongoDB, JWT access/refresh tokens, Cloudinary uploads | Render (Docker) |

`backend/` is self-contained (own `package.json`, `Dockerfile`, `.env.example`) so it can be moved to its own repository. See [backend/README.md](backend/README.md) for the API, socket events and deployment steps.

## Run locally

```bash
# 1. backend (http://localhost:4000)
cd backend && cp .env.example .env && npm install && npm run db:push && npm run dev

# 2. frontend (http://localhost:3000)
cp .env.example .env.local && npm install && npm run dev
```

All API calls go through one client, [`lib/api.ts`](lib/api.ts) (token attach + automatic refresh on 401); the realtime connection is [`lib/socket.ts`](lib/socket.ts); session state is [`context/AuthContext.tsx`](context/AuthContext.tsx).

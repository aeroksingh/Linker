# Snip — URL Shortener

A production-ready URL shortener with JWT auth, click analytics, QR codes, URL expiration, and role-based access control.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/url-shortener run dev` — run the React frontend
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Optional env: `JWT_SECRET` — override default JWT secret in production

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, TailwindCSS, Recharts, Framer Motion, React Query
- API: Express 5 with rate limiting, CORS, JWT auth
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/db/src/schema/` — Drizzle schema: users, urls, clicks
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/api-server/src/lib/` — auth (JWT), shortcode, utilities
- `artifacts/url-shortener/src/` — React frontend

## Architecture decisions

- JWT stored in localStorage (key: `snip_token`), sent as Bearer header on all API calls
- Short codes are 7-char alphanumeric random strings; custom aliases validated to `[a-zA-Z0-9_-]{1,50}`
- Clicks recorded asynchronously to avoid adding latency to redirects
- Rate limiting: 20 req/15min on auth, 100 req/15min on API, 200 req/min on redirect
- `/r/:shortCode` is the redirect path, exposed via the API server alongside `/api`

## Product

- Public landing page with instant URL shortening (no login required for demo)
- Dashboard with stats overview, click charts, top URLs
- URL manager: create with custom alias/expiry/title, toggle active/inactive, copy, view QR code
- Per-URL analytics: device breakdown, referrer chart, location list, clicks over time
- Admin panel (role=admin only): global stats + user list

## Demo accounts (password: `demo123`)

- `admin@snip.io` — admin role
- `demo@snip.io` — regular user

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `pnpm run typecheck:libs` after editing `lib/db/src/schema/` before typechecking artifact packages
- After OpenAPI spec changes, run codegen before starting any frontend work
- The API server serves both `/api` and `/r` paths (redirect handler) — both are listed in `artifact.toml`

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details

# Snip — Architecture & Technical Reference

> URL Shortener — Full-Stack TypeScript, Node.js + React  
> Generated: June 28, 2026

---

## 1. Project Overview

**Snip** is a production-ready URL shortener built as a pnpm monorepo. It provides:

- User authentication with JWT
- Auto-generated and custom short URLs
- Click analytics (device, referrer, location, time series)
- QR code generation
- URL expiration and active/inactive toggling
- Role-based access control (user / admin)
- Rate limiting, input validation, and CORS protection

---

## 2. Technology Stack

| Layer | Technology |
|---|---|
| **Monorepo** | pnpm workspaces |
| **Language** | TypeScript 5.9, Node.js 24 |
| **Frontend** | React 19, Vite 7, TailwindCSS, shadcn/ui |
| **Charts** | Recharts |
| **Animations** | Framer Motion |
| **API Client** | TanStack React Query + Orval-generated hooks |
| **Backend** | Express 5 |
| **Database** | PostgreSQL via Drizzle ORM |
| **Validation** | Zod v4, drizzle-zod |
| **Auth** | JSON Web Tokens (jsonwebtoken), bcryptjs |
| **QR Codes** | qrcode (server-side data URL generation) |
| **Rate Limiting** | express-rate-limit |
| **Logging** | pino / pino-http |
| **API Contract** | OpenAPI 3.1 (Orval codegen) |
| **Build** | esbuild (API server CJS bundle) |

---

## 3. Folder Structure

```
workspace/                              ← monorepo root
│
├── artifacts/                          ← deployable applications
│   ├── api-server/                     ← Express API + redirect handler
│   │   └── src/
│   │       ├── app.ts                  ← Express app, middleware, rate limits
│   │       ├── index.ts                ← server entry point (binds PORT)
│   │       ├── lib/
│   │       │   ├── auth.ts             ← JWT sign/verify, requireAuth, requireAdmin
│   │       │   ├── logger.ts           ← pino singleton logger
│   │       │   └── shortcode.ts        ← code generation, device/referrer parsing
│   │       └── routes/
│   │           ├── index.ts            ← mounts all API sub-routers under /api
│   │           ├── health.ts           ← GET /api/healthz
│   │           ├── auth.ts             ← POST /api/auth/register|login, GET /api/auth/me
│   │           ├── urls.ts             ← CRUD /api/urls, QR code
│   │           ├── analytics.ts        ← /api/analytics/* + /api/urls/:id/analytics
│   │           ├── admin.ts            ← /api/admin/users|stats (admin only)
│   │           └── redirect.ts         ← GET /r/:shortCode (redirect + click tracking)
│   │
│   └── url-shortener/                  ← React + Vite frontend (SPA)
│       └── src/
│           ├── App.tsx                 ← router setup, QueryClient, AuthProvider
│           ├── main.tsx                ← React DOM entry
│           ├── index.css               ← Tailwind base + CSS variables (theme tokens)
│           ├── components/
│           │   ├── auth-provider.tsx   ← AuthContext: user, token, login(), logout()
│           │   ├── layout.tsx          ← AppLayout (sidebar) + PublicLayout (top nav)
│           │   └── ui/                 ← shadcn/ui component library (40+ components)
│           ├── pages/
│           │   ├── landing.tsx         ← Public home, instant shortener form, feature highlights
│           │   ├── login.tsx           ← Login form
│           │   ├── register.tsx        ← Registration form
│           │   ├── dashboard.tsx       ← Stats cards, clicks chart, top URLs
│           │   ├── urls.tsx            ← URL manager: create, list, search, QR, delete
│           │   ├── url-detail.tsx      ← Per-URL analytics: device, referrer, location charts
│           │   ├── admin.tsx           ← Admin console: global stats + user list
│           │   ├── settings.tsx        ← Profile page
│           │   └── not-found.tsx       ← 404 page
│           ├── hooks/
│           │   ├── use-toast.ts        ← Toast notification hook
│           │   └── use-mobile.tsx      ← Responsive breakpoint hook
│           └── lib/
│               └── utils.ts            ← Tailwind class merge utility
│
├── lib/                                ← shared internal packages (composites)
│   ├── api-spec/
│   │   └── openapi.yaml               ← OpenAPI 3.1 contract (source of truth)
│   │   └── orval.config.ts            ← Orval codegen configuration
│   │
│   ├── api-client-react/              ← Orval-generated React Query hooks
│   │   └── src/
│   │       ├── generated/api.ts       ← all useXxx() hooks + query key factories
│   │       ├── generated/api.schemas.ts
│   │       ├── custom-fetch.ts        ← fetch wrapper that injects Bearer token
│   │       └── index.ts               ← barrel export
│   │
│   ├── api-zod/                       ← Orval-generated Zod schemas
│   │   └── src/generated/api.ts       ← RegisterBody, LoginBody, CreateUrlBody, etc.
│   │
│   └── db/                            ← Drizzle ORM + schema
│       ├── drizzle.config.ts          ← points to DATABASE_URL
│       └── src/
│           ├── index.ts               ← exports db client + all tables
│           └── schema/
│               ├── users.ts           ← users table
│               ├── urls.ts            ← urls table
│               └── clicks.ts          ← clicks table
│
├── scripts/                           ← workspace-level utility scripts
├── pnpm-workspace.yaml                ← workspace discovery + catalog pins
├── tsconfig.base.json                 ← shared strict TypeScript defaults
├── tsconfig.json                      ← solution file for composite libs only
└── package.json                       ← root tasks (typecheck, build)
```

---

## 4. Database Schema

The database is PostgreSQL, managed by **Drizzle ORM** with schema-as-code (TypeScript).

### 4.1 `users` table

Stores registered accounts.

```
Column         Type                    Constraints
─────────────────────────────────────────────────────
id             SERIAL                  PRIMARY KEY
name           TEXT                    NOT NULL
email          TEXT                    NOT NULL, UNIQUE
password_hash  TEXT                    NOT NULL
role           ENUM('user','admin')    NOT NULL, DEFAULT 'user'
created_at     TIMESTAMP               NOT NULL, DEFAULT NOW()
```

### 4.2 `urls` table

Stores every shortened URL.

```
Column        Type        Constraints
──────────────────────────────────────────────────────
id            SERIAL      PRIMARY KEY
user_id       INTEGER     NOT NULL, FK → users.id CASCADE DELETE
short_code    TEXT        NOT NULL, UNIQUE
original_url  TEXT        NOT NULL
title         TEXT        (nullable)
is_active     BOOLEAN     NOT NULL, DEFAULT true
expires_at    TIMESTAMP   (nullable)
created_at    TIMESTAMP   NOT NULL, DEFAULT NOW()
```

### 4.3 `clicks` table

One row per redirect hit — enables all analytics.

```
Column      Type       Constraints
────────────────────────────────────────────────
id          SERIAL     PRIMARY KEY
url_id      INTEGER    NOT NULL, FK → urls.id CASCADE DELETE
ip_address  TEXT       (nullable)
user_agent  TEXT       (nullable)
referrer    TEXT       (nullable, parsed hostname)
country     TEXT       (nullable)
device      TEXT       (nullable: 'desktop' | 'mobile' | 'tablet')
clicked_at  TIMESTAMP  NOT NULL, DEFAULT NOW()
```

### Entity Relationships

```
users ──< urls ──< clicks
   1    N      1    N
```

- A user owns many URLs (cascade delete on user removal).
- A URL has many click events (cascade delete on URL removal).
- Clicks are append-only; never updated after insert.

---

## 5. API Endpoints

All endpoints are prefixed with `/api`. Authentication uses `Authorization: Bearer <JWT>`.

### Auth

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register new user, returns token + user |
| POST | `/api/auth/login` | Public | Login, returns token + user |
| GET | `/api/auth/me` | Required | Returns current authenticated user |

### URLs

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/urls` | Required | Paginated list with optional `search`, `page`, `limit` |
| POST | `/api/urls` | Required | Create short URL (optional: `customAlias`, `expiresAt`, `title`) |
| GET | `/api/urls/:id` | Required | Get single URL by ID |
| PATCH | `/api/urls/:id` | Required | Update title, expiry, or active state |
| DELETE | `/api/urls/:id` | Required | Delete a URL (also deletes click history) |
| GET | `/api/urls/:id/qr` | Required | Returns Base64 PNG data URL for QR code |

### Analytics

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/urls/:id/analytics` | Required | Device, referrer, location, clicks over time (30 days) |
| GET | `/api/analytics/dashboard` | Required | Totals: URLs, clicks, active, today/week/month |
| GET | `/api/analytics/clicks-over-time` | Required | Time-series for all user URLs (`?days=30`) |
| GET | `/api/analytics/top-urls` | Required | Top N URLs by click count (`?limit=5`) |

### Admin

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/admin/users` | Admin only | All registered users |
| GET | `/api/admin/stats` | Admin only | Platform totals: users, URLs, clicks, new today |

### Redirect

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/r/:shortCode` | Public | 301 redirect + async click recording |

---

## 6. Security Methodologies

### 6.1 Authentication — JWT (JSON Web Tokens)

- On login/register, the server signs a JWT containing `{ id, email, role }` with a 7-day expiry using `HS256`.
- Secret is read from `JWT_SECRET` environment variable (falls back to a dev default).
- The token is stored in `localStorage` on the client under the key `snip_token`.
- Every API request attaches the token as `Authorization: Bearer <token>`.
- On each protected request, the server verifies the token signature, then re-fetches the user from the database to guard against deleted/disabled accounts.

### 6.2 Password Hashing — bcryptjs

- Passwords are never stored in plaintext.
- bcrypt cost factor: **12** (computationally expensive, resistant to brute-force).
- Only the hash is stored; comparison uses `bcrypt.compare()`.

### 6.3 Rate Limiting — express-rate-limit

Three separate limiters with different tolerances:

| Scope | Window | Max Requests | Target |
|---|---|---|---|
| Auth routes | 15 min | 20 | Prevent credential stuffing |
| API routes | 15 min | 100 | General abuse prevention |
| Redirect routes | 1 min | 200 | Allow high link traffic |

Standard headers (`RateLimit-*`) are returned; legacy `X-RateLimit-*` are disabled.

### 6.4 Input Validation — Zod

- All request bodies are validated with Zod schemas generated from the OpenAPI spec.
- Invalid inputs return HTTP 400 with structured error details before any database operation.
- Custom alias format enforced: `[a-zA-Z0-9_-]{1,50}`.
- URL inputs validated as `format: uri` in the schema.
- Request body size capped at **10 KB** (`express.json({ limit: "10kb" })`).

### 6.5 SQL Injection Prevention

- All database operations use **Drizzle ORM's parameterized queries**. Raw SQL is never constructed from user input.
- Array operations (e.g., `IN (...)`) use Drizzle's `sql` template literals with proper binding.

### 6.6 CORS

- In production, allowed origins are derived strictly from `REPLIT_DOMAINS` (the platform's trusted domain list).
- In development, CORS is open (`*`) for convenience.

### 6.7 Role-Based Access Control

- Two roles: `user` and `admin`.
- `requireAuth` middleware: verifies JWT and loads the user.
- `requireAdmin` middleware: chains `requireAuth`, then checks `user.role === 'admin'`.
- Admin endpoints (`/api/admin/*`) return HTTP 403 for non-admin tokens.
- Users can only read/write their own URLs; ownership is checked on every URL operation.

### 6.8 XSS Prevention

- The API is JSON-only (`Content-Type: application/json`). No HTML is rendered server-side.
- The React frontend escapes all user-provided content through JSX's default encoding.
- Short codes are validated against a strict alphanumeric pattern before any processing.

---

## 7. Redirect & Click Tracking Pipeline

```
Browser → GET /r/:shortCode
              │
              ▼
        Validate short code format
              │
              ▼
        Look up URL in DB
              │
        ┌─────┴──────────────────────────────────┐
        │ Not found → 404                         │
        │ isActive = false → 410                  │
        │ expiresAt < now → 410                   │
        └─────────────────────────────────────────┘
              │ (valid & active)
              ▼
        301 Redirect → originalUrl (immediate response to user)
              │
              ▼ (async, non-blocking)
        Insert into clicks:
          - ip_address (from X-Forwarded-For or socket)
          - user_agent (raw header)
          - device (parsed: desktop / mobile / tablet)
          - referrer (parsed to hostname, or "Direct")
          - country (null — extendable with GeoIP)
          - clicked_at (NOW())
```

Click recording is **fire-and-forget** — the redirect responds immediately without waiting for the DB write to complete, ensuring zero added latency.

---

## 8. API Contract & Codegen Pipeline

The OpenAPI spec (`lib/api-spec/openapi.yaml`) is the single source of truth for the entire API surface. From it, two packages are auto-generated by **Orval**:

```
openapi.yaml
     │
     ├─── lib/api-client-react/  ← React Query hooks (useLogin, useCreateUrl, etc.)
     │         custom-fetch.ts   ← injects Bearer token from localStorage
     │
     └─── lib/api-zod/           ← Zod schemas (LoginBody, CreateUrlBody, etc.)
               used by the API server to validate all request inputs
```

To regenerate after a spec change:
```bash
pnpm --filter @workspace/api-spec run codegen
```

This single command regenerates both packages and runs a full lib typecheck.

---

## 9. Frontend Architecture

### State Management

- **React Query (TanStack)**: all server state (URLs, analytics, user) lives in the query cache.
- **AuthContext** (`components/auth-provider.tsx`): provides `user`, `token`, `login()`, and `logout()`. The JWT is read from and written to `localStorage`.
- The generated `custom-fetch.ts` automatically reads `snip_token` from localStorage and adds the `Authorization` header to every API call — no manual headers in components.

### Routing

React Router v6 with two layout groups:

| Layout | Routes | Guard |
|---|---|---|
| `PublicLayout` (top nav) | `/`, `/login`, `/register` | No auth required |
| `AppLayout` (sidebar) | `/dashboard`, `/urls`, `/urls/:id`, `/admin`, `/settings` | Redirects to `/login` if no token |

Admin routes additionally check `user.role === 'admin'` and redirect away if not authorized.

### Charts & Visualization (Recharts)

| Page | Chart Type | Data Source |
|---|---|---|
| Dashboard | Area chart (clicks over time) | `useGetClicksOverTime` |
| URL Detail | Area chart (clicks over time) | `useGetUrlAnalytics` |
| URL Detail | Pie chart (device breakdown) | `useGetUrlAnalytics` |
| URL Detail | Bar chart (referrer breakdown) | `useGetUrlAnalytics` |
| URL Detail | Progress bars (locations) | `useGetUrlAnalytics` |

---

## 10. Development Commands

```bash
# Install all dependencies
pnpm install

# Start the API server (dev, hot reload)
pnpm --filter @workspace/api-server run dev

# Start the React frontend (dev, HMR)
pnpm --filter @workspace/url-shortener run dev

# Regenerate API hooks + Zod schemas from openapi.yaml
pnpm --filter @workspace/api-spec run codegen

# Push schema changes to the database
pnpm --filter @workspace/db run push

# Typecheck all packages
pnpm run typecheck

# Typecheck only libs (needed before artifact typecheck after schema changes)
pnpm run typecheck:libs
```

---

## 11. Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Production | Override default JWT signing secret |
| `REPLIT_DOMAINS` | Platform | Comma-separated list of trusted domains for CORS |

---

## 12. Demo Accounts

| Email | Password | Role |
|---|---|---|
| `admin@snip.io` | `demo123` | admin |
| `demo@snip.io` | `demo123` | user |

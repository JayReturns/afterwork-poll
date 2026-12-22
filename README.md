# Date Poll

[![CI](https://github.com/JayReturns/afterwork-poll/actions/workflows/ci.yml/badge.svg)](https://github.com/JayReturns/afterwork-poll/actions/workflows/ci.yml)
[![License](https://img.shields.io/github/license/JayReturns/afterwork-poll)](https://github.com/JayReturns/afterwork-poll/blob/main/LICENSE)
[![Docker pulls](https://ghcr-badge.elias.eu.org/shield/JayReturns/afterwork-poll/afterwork-poll)](https://github.com/JayReturns/afterwork-poll/pkgs/container/afterwork-poll)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D26-339933?logo=nodedotjs)](https://nodejs.org/)
[![Vue](https://img.shields.io/badge/Vue-3-4FC08D?logo=vuedotjs)](https://vuejs.org/)
[![Fastify](https://img.shields.io/badge/Fastify-5-000000?logo=fastify)](https://fastify.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript)](https://www.typescriptlang.org/)

Create a poll with selectable dates, share a link, and let people vote
yes / maybe / no for each date.

## Structure

```
.
├── frontend/   # Vue 3 + Vuetify 4 + Vite + Vue Router (TypeScript)
└── backend/    # Fastify 5 + node:sqlite (TypeScript)
```

## Commands

Run from the repository root (npm workspaces):

| Command                | What it does                                    |
| ---------------------- | ----------------------------------------------- |
| `npm install`          | Install all dependencies                        |
| `npm run dev`          | Start backend and frontend together             |
| `npm run dev:backend`  | Backend only — http://127.0.0.1:3000           |
| `npm run dev:frontend` | Frontend only — http://localhost:5173           |
| `npm run build`        | Type-check and build both workspaces            |
| `npm run typecheck`    | Type-check both workspaces                      |
| `npm run test`         | Run tests in any workspace that defines them    |

## How it works

- **Create** (`/`): pick a title, optional description, and one or more dates.
  You receive two links: a poll link for participants and a private admin link
  (shown once — save it).
- **Vote** (`/poll/:id`): a participant enters their name and answers
  yes / maybe / no for every date. Votes are final (one vote per name) and
  results stay hidden until you have voted. After voting, the participant sees
  the results; a cookie remembers that they voted.
- **Admin** (`/admin/:pollId/:token`): the creator sees the results at any time
  and can close the poll. A closed poll accepts no further votes and its
  results become visible to everyone.

The backend stores everything in a SQLite database (Node's built-in
`node:sqlite`, no native dependencies). By default it is created at
`backend/data/polls.db`; set `DB_PATH` to change the location.

## API overview

| Method | Route                         | Purpose                              |
| ------ | ----------------------------- | ------------------------------------ |
| POST   | `/api/polls`                  | Create a poll                        |
| GET    | `/api/polls/:id`              | Poll details (title, dates, closed)  |
| POST   | `/api/polls/:id/votes`        | Cast a vote (name + answers)         |
| GET    | `/api/polls/:id/results`      | Results (after voting or once closed) |
| GET    | `/api/admin/polls/:id`        | Results for the creator (Bearer token) |
| POST   | `/api/admin/polls/:id/close`  | Close the poll (Bearer token)        |
| GET    | `/health`                     | Liveness/readiness probe             |

Admin routes authenticate with `Authorization: Bearer <adminToken>`. The token
is never accepted as a URL parameter, so it cannot leak into access logs or
browser history, and only its SHA-256 hash is stored in the database.

## Dev workflow

- The Vite dev server proxies `/api/*` to the backend (`frontend/vite.config.ts`),
  so the frontend calls `fetch('/api/...')` with no CORS concerns in development.
- Backend routes live in `backend/src/routes/polls.ts`; the server entry point is
  `backend/src/server.ts` (`PORT`, `HOST`, `DB_PATH` env vars are respected).
- Vuetify is configured in `frontend/src/plugins/vuetify.ts`; components are
  auto-imported by `vite-plugin-vuetify`.

## Production

Build both workspaces, then run the backend — it serves the built frontend
and the API from one port:

```sh
npm run build
NODE_ENV=production HOST=0.0.0.0 PORT=3000 DB_PATH=/var/lib/datepoll/polls.db \
  node backend/dist/server.js
```

Or with Docker:

```sh
docker build -t date-poll .
docker run -d -p 3000:3000 -v datepoll-data:/data date-poll
```

### Configuration (environment variables)

| Variable         | Default (prod)            | Purpose                                                        |
| ---------------- | ------------------------- | -------------------------------------------------------------- |
| `NODE_ENV`       | `development`             | `production` enables secure cookies, static serving, info logs |
| `HOST` / `PORT`  | `127.0.0.1` / `3000`      | Listen address (use `0.0.0.0` in containers)                   |
| `DB_PATH`        | `data/polls.db`           | SQLite database location                                       |
| `STATIC_DIR`     | `../frontend/dist` (prod) | Built frontend to serve; unset disables static serving         |
| `COOKIE_SECURE`  | `true` (prod)             | `Secure` flag on the voted cookie — requires HTTPS             |
| `CORS_ORIGIN`    | unset (CORS off)          | Single allowed origin, e.g. `https://poll.example.com`         |
| `RATE_LIMIT_MAX` | `300` (prod) `/min/IP`    | Global rate limit; write routes have stricter fixed limits     |
| `TRUST_PROXY`    | `false`                   | `true` behind a reverse proxy (client IPs from `X-Forwarded-For`) |

Invalid values fail fast at startup. Rate limits per route: poll creation
10/min, votes 30/min, admin routes 30/min per IP; `/health` is never limited.

### Reverse proxy / TLS

Terminate TLS at a reverse proxy (nginx, Caddy, a cloud load balancer) and set
`TRUST_PROXY=true` so rate limits and audit logs see real client IPs. HTTPS is
required for the `Secure` cookie flag; HSTS is emitted by the app
(`Strict-Transport-Security` header).

### Backups

The whole dataset is one SQLite file. Either stop the app and copy the file, or
back up online while it runs:

```sh
sqlite3 "$DB_PATH" ".backup '/backup/polls-$(date +%F).db'"
```

Restoring is copying the file back and restarting. Test restores regularly.

## Security

Controls implemented in the app (mapped to ISO/IEC 27001:2022 Annex A; the
standard itself certifies an organization's management system, not code):

- **A.5.17 / A.8.24 Authentication information, cryptography** — admin tokens
  are 144-bit random values, stored only as SHA-256 hashes (existing plaintext
  tokens are migrated on startup), compared in constant time, and transported
  in the `Authorization` header instead of URLs. Session cookies are
  `HttpOnly`, `SameSite=Lax`, `Secure` in production.
- **A.8.20 / A.8.21 Network security** — security headers via Helmet (CSP,
  HSTS, frame-ancestors `'none'`, `X-Content-Type-Options`), CORS disabled
  unless a single origin is explicitly configured, rate limiting on all
  routes with stricter limits on writes.
- **A.8.15 / A.8.16 Logging, monitoring** — structured JSON logs with
  authorization headers and cookies redacted; audit events for poll creation,
  votes (without participant names), admin authentication failures and poll
  closure; `/health` for monitoring.
- **A.8.25–A.8.28 Secure development** — TypeScript strict mode, parameterized
  SQL only, server-side validation of every input, generic 500 responses
  (internals stay in the logs), strict lint preset
  (`@cloudflare/oxlint-config`), dependency audit on install.
- **A.8.9 / A.8.31 Configuration management, separation of environments** —
  validated environment configuration that fails fast, one production build
  served by the backend, Dockerfile with a non-root runtime user.

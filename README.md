# Date Poll

[![CI](https://github.com/JayReturns/afterwork-poll/actions/workflows/ci.yml/badge.svg)](https://github.com/JayReturns/afterwork-poll/actions/workflows/ci.yml)
[![License](https://img.shields.io/github/license/JayReturns/afterwork-poll)](https://github.com/JayReturns/afterwork-poll/blob/main/LICENSE)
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
├── backend/    # Fastify 5 + node:sqlite (TypeScript)
└── docker/     # Dockerfiles for both images, nginx config, Compose sample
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
- **Admin overview** (`/admin`): searches and manages every poll on the server.
  It is protected by single sign-on via Pocket ID (OIDC) — see
  [Single sign-on](#single-sign-on-pocket-id). Without SSO configuration the
  overview fails closed and is not reachable.

The backend stores everything in a SQLite database (Node's built-in
`node:sqlite`, no native dependencies). By default it is created at
`backend/data/polls.db`; set `DB_PATH` to change the location.

## API overview

| Method | Route                                   | Purpose                                      |
| ------ | --------------------------------------- | -------------------------------------------- |
| POST   | `/api/polls`                            | Create a poll                                |
| GET    | `/api/polls/:id`                        | Poll details (title, dates, closed)          |
| POST   | `/api/polls/:id/votes`                  | Cast a vote (name + answers)                 |
| GET    | `/api/polls/:id/results`                | Results (after voting or once closed)        |
| GET    | `/api/admin/polls/:id`                  | Results for the creator (Bearer token)       |
| POST   | `/api/admin/polls/:id/close`            | Close the poll (Bearer token)                |
| GET    | `/api/auth/me`                          | SSO state: configured + signed-in user       |
| GET    | `/api/auth/login`                       | Start Pocket ID sign-in (302 redirect)       |
| GET    | `/api/auth/callback`                    | OIDC callback; creates the admin session     |
| POST   | `/api/auth/logout`                      | End the admin session                        |
| GET    | `/api/admin/overview/polls`             | Search all polls (admin session required)    |
| GET    | `/api/admin/overview/polls/:id/results` | Results for any poll (admin session)         |
| POST   | `/api/admin/overview/polls/:id/close`   | Close any poll (admin session)               |
| GET    | `/health`                               | Liveness/readiness probe                     |

The per-poll admin routes authenticate with `Authorization: Bearer <adminToken>`.
The token is never accepted as a URL parameter, so it cannot leak into access
logs or browser history, and only its SHA-256 hash is stored in the database.
The admin overview routes (`/api/admin/overview/*`) instead require the OIDC
admin session cookie issued by `/api/auth/callback`; when SSO is not configured
they answer `503` (fail closed).

## Dev workflow

- The Vite dev server proxies `/api/*` to the backend (`frontend/vite.config.ts`),
  so the frontend calls `fetch('/api/...')` with no CORS concerns in development.
- Backend routes live in `backend/src/routes/polls.ts`; the server entry point is
  `backend/src/server.ts` (`PORT`, `HOST`, `DB_PATH` env vars are respected).
- Vuetify is configured in `frontend/src/plugins/vuetify.ts`; components are
  auto-imported by `vite-plugin-vuetify`.

## Production

The app ships as two Docker images, published to GHCR:

| Image | Contents |
| --- | --- |
| `ghcr.io/jayreturns/afterwork-poll-frontend` | Rootless nginx serving the built Vue app; reverse-proxies `/api` and `/health` to the backend |
| `ghcr.io/jayreturns/afterwork-poll-backend` | The Fastify API as a single bundled file (no `node_modules`), running as a non-root user |

The browser only talks to the frontend, so everything stays same-origin:
cookies, the OIDC login redirect and CORS need no extra configuration. Run
both with the sample Compose file:

```sh
docker compose -f docker/compose.yaml up -d
```

The app then listens on http://localhost:3000 and the SQLite database lives
in the `poll-data` volume. `docker/compose.yaml` documents all configuration
options and contains commented `build:` sections to build the images from
source instead of pulling them.

Without Docker, run the backend and serve `frontend/dist` with any static
file server that falls back to `index.html` and proxies `/api` and `/health`
to the backend — `docker/nginx/` contains a working nginx configuration:

```sh
npm run build
NODE_ENV=production HOST=0.0.0.0 PORT=3000 DB_PATH=/var/lib/datepoll/polls.db \
  node backend/dist/server.js
```

### Configuration (environment variables)

| Variable         | Default (prod)            | Purpose                                                        |
| ---------------- | ------------------------- | -------------------------------------------------------------- |
| `NODE_ENV`       | `development`             | `production` enables secure cookies and info logs               |
| `HOST` / `PORT`  | `127.0.0.1` / `3000`      | Listen address (use `0.0.0.0` in containers)                   |
| `DB_PATH`        | `data/polls.db`           | SQLite database location                                       |
| `COOKIE_SECURE`  | `true` (prod)             | `Secure` flag on the voted cookie — requires HTTPS             |
| `CORS_ORIGIN`    | unset (CORS off)          | Single allowed origin, e.g. `https://poll.example.com`         |
| `RATE_LIMIT_MAX` | `300` (prod) `/min/IP`    | Global rate limit; write routes have stricter fixed limits     |
| `TRUST_PROXY`    | `false`                   | `true` behind a reverse proxy (client IPs from `X-Forwarded-For`); the sample Compose file sets it because the backend sits behind the frontend's nginx |
| `OIDC_ISSUER`    | unset (SSO off)           | Pocket ID URL (the OIDC issuer), e.g. `https://id.example.com` |
| `OIDC_CLIENT_ID` | unset                     | Client ID from Pocket ID (all four `OIDC_*` values must be set together) |
| `OIDC_CLIENT_SECRET` | unset                 | Client secret from Pocket ID                                 |
| `OIDC_REDIRECT_URI` | unset                  | Public callback URL registered in Pocket ID, e.g. `https://poll.example.com/api/auth/callback` |
| `ADMIN_ALLOWED_USERS` | unset (no extra filter) | Comma-separated emails; only these users may use the admin overview (case-insensitive) |
| `ADMIN_ALLOWED_GROUPS` | unset (no extra filter) | Comma-separated Pocket ID group names; members may use the admin overview |
| `ADMIN_SESSION_TTL_HOURS` | `12`              | Admin session lifetime in hours (maximum 168)          |

Invalid values fail fast at startup. Rate limits per route: poll creation
10/min, votes 30/min, admin routes 30/min per IP; `/health` is never limited.

### Single sign-on (Pocket ID)

The admin overview (`/admin`) is protected by OpenID Connect against a
[Pocket ID](https://pocket-id.org) instance. Poll creation and voting stay
public; the per-poll admin links (`/admin/:pollId/:token`) keep working with
their secret token as before.

1. In Pocket ID, open **Administration → Clients → Add client**. Enter a name
   and set the callback URL to `https://poll.example.com/api/auth/callback`
   (the public URL of this app plus `/api/auth/callback`). Copy the client ID
   and the client secret (shown once).
2. On the client's **Access** tab, choose which users may sign in — specific
   **Allowed User Groups** or **All users**. This is the primary gate.
3. Configure the app with `OIDC_ISSUER` (your Pocket ID URL, e.g.
   `https://id.example.com`), `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET` and
   `OIDC_REDIRECT_URI` (the same callback URL as in step 1).

Visitors to `/admin` are redirected to Pocket ID, sign in with their passkey,
and return with an httpOnly session cookie. Optionally, `ADMIN_ALLOWED_USERS`
and/or `ADMIN_ALLOWED_GROUPS` add a second, app-level filter on top of the
Pocket ID client access (matching either list grants access; both empty means
every user Pocket ID allows). The filter is re-checked on every request, so
removing someone takes effect immediately, while Pocket ID side group changes
apply at the next sign-in (bounded by `ADMIN_SESSION_TTL_HOURS`).

While any `OIDC_*` value is missing the overview is **closed**: the APIs
return `503` and the page explains that SSO is not configured. Plain `http://`
issuers are only accepted on loopback addresses for local development.

### Reverse proxy / TLS

The frontend container already reverse-proxies `/api` and `/health` to the
backend, so the backend always sits behind a proxy: keep `TRUST_PROXY=true`
(the sample Compose file sets it) so rate limits and audit logs see real
client IPs from `X-Forwarded-For`. Terminate TLS in front of the frontend
container (a reverse proxy, a cloud load balancer, or nginx itself). HTTPS is
required for the `Secure` cookie flag; HSTS is emitted on both frontend and
API responses (`Strict-Transport-Security` header).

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
- **A.8.5 / A.5.17 Admin single sign-on** — the admin overview uses the OIDC
  authorization code flow with PKCE (S256), `state` and `nonce` against Pocket
  ID; ID tokens are verified against the issuer's JWKS (signature, issuer,
  audience, expiry, nonce) via the discovery document, which is pinned to the
  configured issuer. Admin sessions are 256-bit random ids stored only as
  SHA-256 hashes in SQLite, expire after `ADMIN_SESSION_TTL_HOURS`, and are
  re-validated (including the optional email/group allowlists) on every
  request. Post-login redirects are restricted to local paths, login state is
  single-use, and the overview fails closed (`503`) when SSO is not configured.
- **A.8.20 / A.8.21 Network security** — security headers via Helmet on API
  responses and via nginx on frontend responses (CSP, HSTS,
  frame-ancestors `'none'`, `X-Content-Type-Options`), CORS disabled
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
  validated environment configuration that fails fast, separate frontend
  (rootless nginx) and backend (non-root Node.js) images.

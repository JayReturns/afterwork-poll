# Date Poll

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
| GET    | `/api/polls/:id`               | Poll details (title, dates, closed)  |
| POST   | `/api/polls/:id/votes`         | Cast a vote (name + answers)         |
| GET    | `/api/polls/:id/results`       | Results (after voting or once closed) |
| GET    | `/api/admin/polls/:id`         | Results for the creator (`?token=`) |
| POST   | `/api/admin/polls/:id/close`   | Close the poll (`{ token }`)        |

## Dev workflow

- The Vite dev server proxies `/api/*` to the backend (`frontend/vite.config.ts`),
  so the frontend calls `fetch('/api/...')` with no CORS concerns in development.
- Backend routes live in `backend/src/routes/polls.ts`; the server entry point is
  `backend/src/server.ts` (`PORT`, `HOST`, `DB_PATH` env vars are respected).
- Vuetify is configured in `frontend/src/plugins/vuetify.ts`; components are
  auto-imported by `vite-plugin-vuetify`.

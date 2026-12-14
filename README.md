# App

Full-stack web app scaffold: Vue 3 + Vuetify frontend, Fastify backend, all TypeScript on Node 26.

## Structure

```
.
├── frontend/   # Vue 3 + Vuetify 4 + Vite + Pinia + Vue Router (TypeScript)
└── backend/    # Fastify 5 + @fastify/cors (TypeScript, run with tsx)
```

## Commands

Run from the repository root (npm workspaces):

| Command                     | What it does                                    |
| --------------------------- | ----------------------------------------------- |
| `npm install`               | Install all dependencies                        |
| `npm run dev`               | Start backend and frontend together             |
| `npm run dev:backend`       | Backend only — http://127.0.0.1:3000            |
| `npm run dev:frontend`      | Frontend only — http://localhost:5173           |
| `npm run build`             | Type-check and build both workspaces            |
| `npm run typecheck`         | Type-check both workspaces                      |
| `npm run test`              | Run tests in any workspace that defines them    |

## Dev workflow

- The Vite dev server proxies `/api/*` to the backend (`frontend/vite.config.ts`), so the frontend can call `fetch('/api/hello')` with no CORS concerns in development.
- The backend still registers `@fastify/cors`, so direct cross-origin calls during development also work.
- Backend routes live in `backend/src/app.ts`; the server entry point is `backend/src/server.ts` (`PORT` and `HOST` env vars are respected).
- Vuetify is configured in `frontend/src/plugins/vuetify.ts`; components are auto-imported by `vite-plugin-vuetify`.

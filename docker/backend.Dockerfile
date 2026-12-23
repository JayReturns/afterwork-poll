# syntax=docker/dockerfile:1

# Backend image: the Fastify API bundled into a single file (no node_modules
# needed at runtime). The built frontend is NOT part of this image — it is
# served by the frontend image, which reverse-proxies /api to this service.

# ---- Backend bundle (single file, no node_modules needed at runtime) ----
FROM node:26-alpine AS backend-build
WORKDIR /app
COPY package.json package-lock.json ./
COPY frontend/package.json frontend/package.json
COPY backend/package.json backend/package.json
RUN npm ci
COPY backend/ backend/
RUN npm run bundle --workspace backend

# ---- Runtime: just the bundle and Node itself ----
FROM node:26-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=backend-build /app/backend/dist/server.bundle.js backend/server.bundle.js

ENV HOST=0.0.0.0 \
    PORT=3000 \
    DB_PATH=/data/polls.db
RUN mkdir -p /data && chown node:node /data
VOLUME /data
EXPOSE 3000
USER node
CMD ["node", "backend/server.bundle.js"]

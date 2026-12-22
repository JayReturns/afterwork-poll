# syntax=docker/dockerfile:1

# ---- Frontend build ----
FROM node:26-alpine AS frontend-build
WORKDIR /app
ARG APP_VERSION
COPY package.json package-lock.json ./
COPY frontend/package.json frontend/package.json
COPY backend/package.json backend/package.json
RUN npm ci
COPY frontend/ frontend/
RUN APP_VERSION="${APP_VERSION}" npm run build --workspace frontend

# ---- Backend bundle (single file, no node_modules needed at runtime) ----
FROM node:26-alpine AS backend-build
WORKDIR /app
COPY package.json package-lock.json ./
COPY frontend/package.json frontend/package.json
COPY backend/package.json backend/package.json
RUN npm ci
COPY backend/ backend/
RUN npm run bundle --workspace backend

# ---- Runtime: just the bundle, the frontend build and Node itself ----
FROM node:26-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=backend-build /app/backend/dist/server.bundle.js backend/server.bundle.js
COPY --from=frontend-build /app/frontend/dist frontend/dist

ENV HOST=0.0.0.0 \
    PORT=3000 \
    STATIC_DIR=/app/frontend/dist \
    DB_PATH=/data/polls.db
RUN mkdir -p /data && chown node:node /data
VOLUME /data
EXPOSE 3000
USER node
CMD ["node", "backend/server.bundle.js"]

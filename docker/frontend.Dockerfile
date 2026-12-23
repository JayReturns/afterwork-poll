# syntax=docker/dockerfile:1

# Frontend image: builds the Vue SPA and serves it with nginx, which also
# reverse-proxies /api and /health to the backend image so the browser only
# ever talks to one origin (cookies, OIDC redirects, no CORS needed).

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

# ---- Runtime: static files behind nginx (rootless, port 8080) ----
FROM nginx/nginx-unprivileged:stable-alpine AS runtime
# --chmod keeps the files readable by the unprivileged nginx user regardless
# of the file modes in the build context.
COPY --chmod=644 docker/nginx/security-headers.conf /etc/nginx/security-headers.conf
# Rendered to /etc/nginx/conf.d/default.conf by the image entrypoint at
# container start (envsubst), replacing the stock default server.
COPY --chmod=644 docker/nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=frontend-build /app/frontend/dist /usr/share/nginx/html

# Upstream for the /api and /health reverse proxy; overridable at runtime.
# The defaults match the backend service name in docker/compose.yaml.
ENV BACKEND_HOST=backend \
    BACKEND_PORT=3000

EXPOSE 8080

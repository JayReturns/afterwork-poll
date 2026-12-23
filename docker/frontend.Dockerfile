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
USER root
# Plain COPYs: permissions are normalized explicitly in the RUN below — the
# auto-created /etc/nginx/templates directory ended up without execute
# permission for the unprivileged runtime user.
COPY docker/nginx/security-headers.conf /etc/nginx/security-headers.conf
COPY docker/nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=frontend-build /app/frontend/dist /usr/share/nginx/html

# Upstream for the /api and /health reverse proxy; overridable at runtime.
# The defaults match the backend service name in docker/compose.yaml.
ENV BACKEND_HOST=backend \
    BACKEND_PORT=3000

# Normalize permissions for the unprivileged runtime user: the auto-created
# /etc/nginx/templates directory must be enterable and the files readable —
# otherwise the entrypoint's template render fails with "Permission denied"
# and silently keeps the stock config, which answers every /api call with a
# 404. Then bake the rendered config into the image so the /api and /health
# proxying is active unconditionally; the entrypoint can still re-render at
# container start for runtime BACKEND_HOST/PORT overrides, and the baked
# file stays writable for that re-render (chown nginx).
RUN chmod 0755 /etc/nginx/templates \
    && chmod 0644 /etc/nginx/templates/default.conf.template /etc/nginx/security-headers.conf \
    && envsubst '${BACKEND_HOST} ${BACKEND_PORT}' \
         < /etc/nginx/templates/default.conf.template \
         > /etc/nginx/conf.d/default.conf \
    && chown nginx /etc/nginx/conf.d/default.conf

USER nginx
EXPOSE 8080

import type { FastifyInstance, FastifyReply } from 'fastify'
import type { DatabaseSync } from 'node:sqlite'
import type { AppConfig } from '../config.js'
import { OidcClient, isAllowed } from '../oidc.js'
import type { OidcIdentity } from '../oidc.js'
import {
  ADMIN_SESSION_COOKIE,
  adminSessionFromRequest,
  createAdminSession,
  deleteAdminSession,
} from '../sessions.js'

/**
 * Only local paths are accepted as post-login redirect targets. Backslashes
 * and whitespace are rejected because browsers normalize `\` to `/` in the
 * Location header, which would turn `/\evil.example` into `//evil.example`.
 */
function sanitizeReturnTo(value: unknown): string {
  if (typeof value === 'string' && /^\/(?!\/)[^\s\\]*$/.test(value)) {
    return value
  }
  return '/admin'
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * Minimal standalone error page for failed logins. Rendering it here (instead
 * of redirecting to the SPA) avoids a login redirect loop when sign-in is
 * denied. Deliberately unstyled and without any user-controlled content
 * beyond the escaped message.
 */
function authErrorPage(title: string, message: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
</head>
<body style="font-family: system-ui, sans-serif; max-width: 40rem; margin: 4rem auto; padding: 0 1rem; line-height: 1.5;">
<h1>${escapeHtml(title)}</h1>
<p>${escapeHtml(message)}</p>
<p><a href="/admin">Back to the admin page</a></p>
</body>
</html>`
}

function sendAuthError(reply: FastifyReply, statusCode: number, title: string, message: string) {
  return reply.code(statusCode).type('text/html; charset=utf-8').send(authErrorPage(title, message))
}

export function registerAuthRoutes(app: FastifyInstance, db: DatabaseSync, config: AppConfig) {
  const oidc = config.oidc === null ? null : new OidcClient(config.oidc)

  /**
   * Session state for the SPA. Always answers 200 so the router guard can
   * distinguish "SSO not configured" from "not signed in" without a 401.
   */
  app.get(
    '/api/auth/me',
    { config: { rateLimit: { max: 120, timeWindow: '1 minute' } } },
    async (request) => {
      if (oidc === null || config.oidc === null) {
        return { configured: false, user: null }
      }
      const session = adminSessionFromRequest(request, db)
      return {
        configured: true,
        user: session ? { name: session.name, email: session.email } : null,
      }
    },
  )

  app.get<{ Querystring: { returnTo?: unknown } }>(
    '/api/auth/login',
    { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } },
    async (request, reply) => {
      if (oidc === null) {
        return reply.code(503).send({ error: 'Admin SSO is not configured on this server.' })
      }
      let url: string
      try {
        url = await oidc.beginLogin(sanitizeReturnTo(request.query.returnTo))
      } catch (error) {
        request.log.error({ err: error }, 'OIDC login initiation failed')
        return reply.code(502).send({ error: 'Could not reach the sign-in provider.' })
      }
      return reply.redirect(url)
    },
  )

  app.get<{ Querystring: { code?: unknown; state?: unknown } }>(
    '/api/auth/callback',
    { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } },
    async (request, reply) => {
      if (oidc === null || config.oidc === null) {
        return reply.code(503).send({ error: 'Admin SSO is not configured on this server.' })
      }
      const { code, state } = request.query
      if (typeof code !== 'string' || typeof state !== 'string' || !code || !state) {
        return sendAuthError(reply, 400, 'Sign-in failed', 'The sign-in response was incomplete.')
      }
      let result: { identity: OidcIdentity; returnTo: string }
      try {
        result = await oidc.handleCallback(code, state)
      } catch (error) {
        // Details stay in the logs; the user only sees a generic message.
        request.log.warn({ err: error, ip: request.ip }, 'admin sign-in failed')
        return sendAuthError(
          reply,
          400,
          'Sign-in failed',
          'The sign-in could not be completed. Please try again.',
        )
      }
      if (!isAllowed(config.oidc, result.identity)) {
        request.log.warn(
          { userId: result.identity.sub, ip: request.ip },
          'admin sign-in denied by allowlist',
        )
        return sendAuthError(
          reply,
          403,
          'Access denied',
          'Your account is not allowed to access the admin area.',
        )
      }
      const { id, session } = createAdminSession(db, {
        userSub: result.identity.sub,
        email: result.identity.email,
        name: result.identity.name,
        groups: result.identity.groups,
        ttlHours: config.oidc.sessionTtlHours,
      })
      reply.setCookie(ADMIN_SESSION_COOKIE, id, {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        secure: config.cookieSecure,
        maxAge: config.oidc.sessionTtlHours * 60 * 60,
      })
      request.log.info({ userId: session.userSub, ip: request.ip }, 'admin signed in')
      return reply.redirect(result.returnTo)
    },
  )

  app.post(
    '/api/auth/logout',
    { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } },
    async (request, reply) => {
      const id = request.cookies[ADMIN_SESSION_COOKIE]
      if (typeof id === 'string') {
        deleteAdminSession(db, id)
      }
      reply.clearCookie(ADMIN_SESSION_COOKIE, { path: '/' })
      return { ok: true }
    },
  )
}

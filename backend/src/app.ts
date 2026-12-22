import { existsSync } from 'node:fs'
import fastify from 'fastify'
import cookie from '@fastify/cookie'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import staticPlugin from '@fastify/static'
import type { AppConfig } from './config.js'
import { migrateAdminTokens, openDatabase } from './db.js'
import { registerAdminRoutes } from './routes/admin.js'
import { registerAuthRoutes } from './routes/auth.js'
import { registerPollRoutes } from './routes/polls.js'

export async function buildApp(config: AppConfig) {
  const app = fastify({
    logger: {
      level: config.isProduction ? 'info' : 'debug',
      // Never write credentials or session cookies into the logs.
      redact: {
        paths: ['req.headers.authorization', 'req.headers.cookie'],
        remove: true,
      },
    },
    trustProxy: config.trustProxy,
  })

  const db = openDatabase(config.dbPath)
  const migrated = migrateAdminTokens(db)
  if (migrated > 0) {
    app.log.warn({ count: migrated }, 'hashed admin tokens that were stored in plaintext')
  }

  // Security headers. The CSP allows the Vue/Vuetify SPA (which injects
  // inline styles) while blocking plugins, frames and foreign scripts.
  // Plugins are awaited so they have booted before routes are registered:
  // @fastify/rate-limit only sees routes via its onRoute hook.
  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        fontSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  })

  // CORS is opt-in: same-origin deployments (the default) need none, and
  // reflecting arbitrary origins with credentials is never allowed.
  if (config.corsOrigin !== null) {
    // Array form: the header is only emitted when the request origin matches.
    await app.register(cors, { origin: [config.corsOrigin], credentials: false })
  }

  await app.register(rateLimit, {
    global: true,
    max: config.rateLimitMax,
    timeWindow: '1 minute',
  })

  await app.register(cookie)
  registerPollRoutes(app, db, config)
  registerAuthRoutes(app, db, config)
  registerAdminRoutes(app, db, config)

  // Load balancers and uptime checks poll this; never rate-limit it.
  app.get('/health', { config: { rateLimit: false } }, async () => {
    db.prepare('SELECT 1').get()
    return { status: 'ok' }
  })

  if (config.staticDir !== null) {
    if (!existsSync(config.staticDir)) {
      throw new Error(`STATIC_DIR does not exist: ${config.staticDir}`)
    }
    await app.register(staticPlugin, { root: config.staticDir, prefix: '/' })
    // SPA fallback: client-side routes get index.html, unknown API paths
    // get a JSON 404.
    app.setNotFoundHandler((request, reply) => {
      if (request.method === 'GET' && !request.raw.url?.startsWith('/api')) {
        return reply.sendFile('index.html')
      }
      return reply.code(404).send({ error: 'Not found.' })
    })
  }

  // Never leak internal error details (SQL messages, stack traces) to clients.
  app.setErrorHandler((error: unknown, request, reply) => {
    const statusCode =
      typeof error === 'object' &&
      error !== null &&
      'statusCode' in error &&
      typeof error.statusCode === 'number'
        ? error.statusCode
        : 500
    if (statusCode >= 500) {
      request.log.error({ err: error }, 'request failed')
      return reply.code(500).send({ error: 'Internal server error.' })
    }
    const message = error instanceof Error ? error.message : 'Request failed.'
    return reply.code(statusCode).send({ error: message })
  })

  app.addHook('onClose', async () => {
    db.close()
  })

  return app
}

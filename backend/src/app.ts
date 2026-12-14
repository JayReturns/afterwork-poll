import fastify from 'fastify'
import cookie from '@fastify/cookie'
import cors from '@fastify/cors'
import { openDatabase } from './db.js'
import { registerPollRoutes } from './routes/polls.js'

export function buildApp(dbPath: string) {
  const app = fastify({
    logger: true,
  })

  const db = openDatabase(dbPath)

  app.register(cors, {
    origin: true,
    credentials: true,
  })
  app.register(cookie)
  registerPollRoutes(app, db)

  app.addHook('onClose', async () => {
    db.close()
  })

  return app
}

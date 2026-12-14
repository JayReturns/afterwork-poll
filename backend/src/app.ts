import fastify from 'fastify'
import cors from '@fastify/cors'

export interface HelloResponse {
  message: string
}

export function buildApp() {
  const app = fastify({
    logger: true,
  })

  app.register(cors, {
    origin: true,
  })

  app.get('/api/health', async () => {
    return { status: 'ok' }
  })

  app.get<{ Reply: HelloResponse }>('/api/hello', async (request, reply) => {
    return reply.send({ message: 'Hello from Fastify' })
  })

  return app
}

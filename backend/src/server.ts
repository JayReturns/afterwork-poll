import { buildApp } from './app.js'
import { loadConfig } from './config.js'

const config = loadConfig()
const app = await buildApp(config)

try {
  await app.listen({ port: config.port, host: config.host })
} catch (err) {
  app.log.error(err)
  process.exit(1)
}

let shuttingDown = false
function shutdown(signal: string): void {
  if (shuttingDown) {
    return
  }
  shuttingDown = true
  app.log.info({ signal }, 'shutting down')
  // Force-exit if graceful close takes too long (e.g. keep-alive connections).
  const forceExit = setTimeout(() => process.exit(1), 10_000)
  forceExit.unref()
  void app.close().then(
    () => process.exit(0),
    (err: unknown) => {
      app.log.error({ err }, 'shutdown failed')
      process.exit(1)
    },
  )
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))

import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

export interface AppConfig {
  port: number
  host: string
  dbPath: string
  isProduction: boolean
  /** Allowed CORS origin; null disables CORS (same-origin deployments need none). */
  corsOrigin: string | null
  /** Secure flag for the voted cookie; requires HTTPS in front of the app. */
  cookieSecure: boolean
  /** Global rate limit per client IP, requests per minute. */
  rateLimitMax: number
  /** Directory with the built frontend; null disables static file serving. */
  staticDir: string | null
  /** Trust X-Forwarded-For etc. for client IPs (set when behind a proxy). */
  trustProxy: boolean
}

function readPort(value: string | undefined): number {
  const port = Number(value ?? '3000')
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT: ${value}`)
  }
  return port
}

function readPositiveInt(value: string | undefined, fallback: number, name: string): number {
  if (value === undefined) {
    return fallback
  }
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`Invalid ${name}: ${value}`)
  }
  return parsed
}

function readBool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) {
    return fallback
  }
  if (value === 'true') return true
  if (value === 'false') return false
  throw new Error(`Invalid boolean value: ${value} (expected "true" or "false")`)
}

/**
 * Reads and validates the environment. Misconfiguration fails fast at
 * startup instead of surfacing as a runtime security gap.
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const isProduction = env.NODE_ENV === 'production'

  const corsOrigin = env.CORS_ORIGIN ?? null
  if (corsOrigin !== null && !/^https?:\/\/[^\s/]+$/i.test(corsOrigin)) {
    throw new Error(`Invalid CORS_ORIGIN: ${corsOrigin} (expected e.g. https://poll.example.com)`)
  }

  // Default static dir points at the sibling frontend build output; in
  // containers set STATIC_DIR explicitly.
  const defaultStaticDir = resolve(import.meta.dirname, '../../frontend/dist')
  const staticDir = env.STATIC_DIR ?? (isProduction ? defaultStaticDir : null)
  if (staticDir !== null && !existsSync(staticDir)) {
    throw new Error(`STATIC_DIR does not exist: ${staticDir} (run the frontend build first)`)
  }

  return {
    port: readPort(env.PORT),
    host: env.HOST ?? '127.0.0.1',
    dbPath: env.DB_PATH ?? 'data/polls.db',
    isProduction,
    corsOrigin,
    cookieSecure: readBool(env.COOKIE_SECURE, isProduction),
    rateLimitMax: readPositiveInt(env.RATE_LIMIT_MAX, isProduction ? 300 : 1000, 'RATE_LIMIT_MAX'),
    staticDir,
    trustProxy: readBool(env.TRUST_PROXY, false),
  }
}

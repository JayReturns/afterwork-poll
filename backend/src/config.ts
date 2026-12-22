import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

export interface OidcConfig {
  /** Pocket ID base URL (the OIDC issuer), e.g. https://id.example.com. */
  issuer: string
  clientId: string
  clientSecret: string
  /** Public callback URL registered in Pocket ID, e.g. https://poll.example.com/api/auth/callback. */
  redirectUri: string
  /**
   * Extra allowlist of lowercase email addresses. Together with
   * allowedGroups it restricts who may use the admin area; empty lists
   * mean every user Pocket ID allows for this client is accepted.
   */
  allowedUsers: string[]
  /** Extra allowlist of Pocket ID group names (matching the groups claim). */
  allowedGroups: string[]
  /** Admin session lifetime in hours. */
  sessionTtlHours: number
}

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
  /**
   * OIDC single sign-on for the admin overview; null when not configured.
   * The admin overview fails closed (503) while this is null.
   */
  oidc: OidcConfig | null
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

/** Splits a comma-separated env list into trimmed, non-empty entries. */
function readList(value: string | undefined): string[] {
  if (value === undefined) {
    return []
  }
  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0)
}

/**
 * Validates an absolute http(s) URL. Plain HTTP is only accepted for
 * loopback hosts so local development against a local Pocket ID works.
 */
function readHttpUrl(value: string, name: string): string {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error(`Invalid ${name}: ${value} (expected an absolute URL)`)
  }
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (url.protocol === 'https:' || (url.protocol === 'http:' && loopback)) {
    return value
  }
  throw new Error(`Invalid ${name}: ${value} (expected https://, or http:// on localhost for dev)`)
}

/**
 * Reads the optional OIDC configuration. All four connection values must be
 * set together; a partial configuration fails fast instead of leaving the
 * admin overview unprotected or unreachable for a subtle reason.
 */
function readOidc(env: NodeJS.ProcessEnv): OidcConfig | null {
  const issuer = env.OIDC_ISSUER?.trim().replace(/\/+$/, '')
  const clientId = env.OIDC_CLIENT_ID?.trim()
  const clientSecret = env.OIDC_CLIENT_SECRET
  const redirectUri = env.OIDC_REDIRECT_URI?.trim()
  if (!issuer && !clientId && !clientSecret && !redirectUri) {
    return null
  }
  if (!issuer || !clientId || !clientSecret || !redirectUri) {
    throw new Error(
      'OIDC_ISSUER, OIDC_CLIENT_ID, OIDC_CLIENT_SECRET and OIDC_REDIRECT_URI must all be set together',
    )
  }
  const sessionTtlHours = readPositiveInt(
    env.ADMIN_SESSION_TTL_HOURS,
    12,
    'ADMIN_SESSION_TTL_HOURS',
  )
  if (sessionTtlHours > 168) {
    throw new Error(`Invalid ADMIN_SESSION_TTL_HOURS: ${sessionTtlHours} (maximum is 168)`)
  }
  return {
    issuer: readHttpUrl(issuer, 'OIDC_ISSUER'),
    clientId,
    clientSecret,
    redirectUri: readHttpUrl(redirectUri, 'OIDC_REDIRECT_URI'),
    allowedUsers: readList(env.ADMIN_ALLOWED_USERS).map((user) => user.toLowerCase()),
    allowedGroups: readList(env.ADMIN_ALLOWED_GROUPS),
    sessionTtlHours,
  }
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
    oidc: readOidc(env),
  }
}

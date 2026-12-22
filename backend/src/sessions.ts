import type { FastifyRequest } from 'fastify'
import type { DatabaseSync } from 'node:sqlite'
import { hashToken, randomId } from './validate.js'

/** Name of the httpOnly cookie that carries the admin session id. */
export const ADMIN_SESSION_COOKIE = 'admin_session'

export interface AdminSession {
  userSub: string
  email: string
  name: string
  groups: string[]
  createdAt: string
  expiresAt: string
}

interface AdminSessionRow {
  id_hash: string
  user_sub: string
  email: string
  name: string
  groups: string
  created_at: string
  expires_at: string
}

function toSession(row: AdminSessionRow): AdminSession {
  let groups: string[] = []
  try {
    const parsed: unknown = JSON.parse(row.groups)
    if (Array.isArray(parsed)) {
      groups = parsed.filter((group): group is string => typeof group === 'string')
    }
  } catch {
    // Corrupt row: treat as no groups (fail closed on group allowlists).
  }
  return {
    userSub: row.user_sub,
    email: row.email,
    name: row.name,
    groups,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
  }
}

export function deleteExpiredAdminSessions(db: DatabaseSync): number {
  const result = db
    .prepare('DELETE FROM admin_sessions WHERE expires_at <= ?')
    .run(new Date().toISOString())
  return Number(result.changes)
}

/**
 * Creates a session and returns the plaintext id that goes into the cookie.
 * Only the SHA-256 hash is stored, mirroring the admin token handling.
 */
export function createAdminSession(
  db: DatabaseSync,
  input: {
    userSub: string
    email: string
    name: string
    groups: string[]
    ttlHours: number
  },
): { id: string; session: AdminSession } {
  deleteExpiredAdminSessions(db)
  const id = randomId(32)
  const now = new Date()
  const expiresAt = new Date(now.getTime() + input.ttlHours * 60 * 60 * 1000)
  const session: AdminSession = {
    userSub: input.userSub,
    email: input.email,
    name: input.name,
    groups: input.groups,
    createdAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
  }
  db.prepare(
    'INSERT INTO admin_sessions (id_hash, user_sub, email, name, groups, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).run(
    hashToken(id),
    session.userSub,
    session.email,
    session.name,
    JSON.stringify(session.groups),
    session.createdAt,
    session.expiresAt,
  )
  return { id, session }
}

/** Returns the session for a cookie id, or null when unknown or expired. */
export function getAdminSession(db: DatabaseSync, id: string): AdminSession | null {
  const row = db.prepare('SELECT * FROM admin_sessions WHERE id_hash = ?').get(hashToken(id)) as
    AdminSessionRow | undefined
  if (!row) {
    return null
  }
  if (row.expires_at <= new Date().toISOString()) {
    db.prepare('DELETE FROM admin_sessions WHERE id_hash = ?').run(row.id_hash)
    return null
  }
  return toSession(row)
}

export function deleteAdminSession(db: DatabaseSync, id: string): void {
  db.prepare('DELETE FROM admin_sessions WHERE id_hash = ?').run(hashToken(id))
}

/** Reads the authenticated admin session from the request's cookie, if any. */
export function adminSessionFromRequest(
  request: FastifyRequest,
  db: DatabaseSync,
): AdminSession | null {
  const id = request.cookies[ADMIN_SESSION_COOKIE]
  return typeof id === 'string' ? getAdminSession(db, id) : null
}

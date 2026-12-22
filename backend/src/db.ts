import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { hashToken } from './validate.js'

export interface PollRow {
  id: string
  admin_token: string
  title: string
  description: string
  closed: number
  created_at: string
}

export interface OptionRow {
  id: string
  poll_id: string
  date: string
  position: number
}

export interface VoteRow {
  id: string
  poll_id: string
  name: string
  created_at: string
}

export interface AnswerRow {
  vote_id: string
  option_id: string
  answer: string
}

export type Answer = 'yes' | 'maybe' | 'no'

const SCHEMA = `
CREATE TABLE IF NOT EXISTS polls (
  id TEXT PRIMARY KEY,
  admin_token TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  closed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS options (
  id TEXT PRIMARY KEY,
  poll_id TEXT NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  position INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS votes (
  id TEXT PRIMARY KEY,
  poll_id TEXT NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (poll_id, name)
);

CREATE TABLE IF NOT EXISTS answers (
  vote_id TEXT NOT NULL REFERENCES votes(id) ON DELETE CASCADE,
  option_id TEXT NOT NULL REFERENCES options(id) ON DELETE CASCADE,
  answer TEXT NOT NULL CHECK (answer IN ('yes', 'maybe', 'no')),
  PRIMARY KEY (vote_id, option_id)
);

CREATE INDEX IF NOT EXISTS idx_options_poll ON options(poll_id);
CREATE INDEX IF NOT EXISTS idx_votes_poll ON votes(poll_id);
CREATE INDEX IF NOT EXISTS idx_answers_vote ON answers(vote_id);

CREATE TABLE IF NOT EXISTS admin_sessions (
  id_hash TEXT PRIMARY KEY,
  user_sub TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL DEFAULT '',
  groups TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_expiry ON admin_sessions(expires_at);
`

export function openDatabase(dbPath: string): DatabaseSync {
  mkdirSync(dirname(resolve(dbPath)), { recursive: true })
  const db = new DatabaseSync(dbPath)
  db.exec('PRAGMA foreign_keys = ON')
  db.exec(SCHEMA)
  return db
}

export function runInTransaction(db: DatabaseSync, fn: () => void): void {
  db.exec('BEGIN IMMEDIATE')
  try {
    fn()
    db.exec('COMMIT')
  } catch (err) {
    try {
      db.exec('ROLLBACK')
    } catch {
      // connection already rolled back
    }
    throw err
  }
}

const HASHED_TOKEN_RE = /^[0-9a-f]{64}$/

/**
 * Hashes admin tokens that are still stored in plaintext (rows created
 * before token hashing was introduced). Hashed tokens are 64 hex chars;
 * plaintext tokens from randomId(18) are 24 base64url chars. Returns the
 * number of migrated rows.
 */
export function migrateAdminTokens(db: DatabaseSync): number {
  const rows = db
    .prepare('SELECT id, admin_token FROM polls')
    .all() as unknown as { id: string; admin_token: string }[]
  const update = db.prepare('UPDATE polls SET admin_token = ? WHERE id = ?')
  let migrated = 0
  for (const row of rows) {
    if (!HASHED_TOKEN_RE.test(row.admin_token)) {
      update.run(hashToken(row.admin_token), row.id)
      migrated += 1
    }
  }
  return migrated
}

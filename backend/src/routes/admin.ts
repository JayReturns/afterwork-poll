import type { FastifyInstance } from 'fastify'
import type { DatabaseSync } from 'node:sqlite'
import { buildResults, getPoll } from './polls.js'

export interface AdminPollSummaryDto {
  id: string
  title: string
  description: string
  closed: boolean
  createdAt: string
  optionCount: number
  voteCount: number
}

const MAX_SEARCH_LENGTH = 200
const MAX_RESULTS = 100

/** Escapes LIKE wildcards so the search term is matched literally. */
function escapeLike(term: string): string {
  return term.replace(/[\\%_]/g, (char) => `\\${char}`)
}

/**
 * Admin overview endpoints. These intentionally have NO permission check
 * yet (the overview page is meant to be reachable by URL alone for now).
 * Add an authentication/authorization check here before exposing this
 * on a public deployment.
 */
export function registerAdminRoutes(app: FastifyInstance, db: DatabaseSync) {
  app.get<{ Querystring: { search?: unknown } }>(
    '/api/admin/overview/polls',
    { config: { rateLimit: { max: 60, timeWindow: '1 minute' } } },
    async (request) => {
      const raw = request.query.search
      const search = typeof raw === 'string' ? raw.trim().slice(0, MAX_SEARCH_LENGTH) : ''
      // An empty search degenerates to LIKE '%%', which matches every poll.
      const like = `%${escapeLike(search)}%`
      const rows = db
        .prepare(
          `SELECT p.id, p.title, p.description, p.closed, p.created_at,
            (SELECT COUNT(*) FROM options o WHERE o.poll_id = p.id) AS option_count,
            (SELECT COUNT(*) FROM votes v WHERE v.poll_id = p.id) AS vote_count
          FROM polls p
          WHERE p.id = ? OR p.title LIKE ? ESCAPE '\\' OR p.description LIKE ? ESCAPE '\\'
          ORDER BY p.created_at DESC
          LIMIT ?`,
        )
        .all(search, like, like, MAX_RESULTS) as unknown as {
        id: string
        title: string
        description: string
        closed: number
        created_at: string
        option_count: number
        vote_count: number
      }[]
      const polls: AdminPollSummaryDto[] = rows.map((row) => ({
        id: row.id,
        title: row.title,
        description: row.description,
        closed: row.closed === 1,
        createdAt: row.created_at,
        optionCount: row.option_count,
        voteCount: row.vote_count,
      }))
      return { polls }
    },
  )

  app.get<{ Params: { id: string } }>(
    '/api/admin/overview/polls/:id/results',
    { config: { rateLimit: { max: 60, timeWindow: '1 minute' } } },
    async (request, reply) => {
      const poll = getPoll(db, request.params.id)
      if (!poll) {
        return reply.code(404).send({ error: 'Poll not found.' })
      }
      return buildResults(db, poll)
    },
  )

  app.post<{ Params: { id: string } }>(
    '/api/admin/overview/polls/:id/close',
    { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } },
    async (request, reply) => {
      const poll = getPoll(db, request.params.id)
      if (!poll) {
        return reply.code(404).send({ error: 'Poll not found.' })
      }
      db.prepare('UPDATE polls SET closed = 1 WHERE id = ?').run(poll.id)
      request.log.info({ pollId: poll.id, ip: request.ip }, 'poll closed via admin overview')
      return { closed: true }
    },
  )
}

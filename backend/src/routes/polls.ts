import { timingSafeEqual } from 'node:crypto'
import type { FastifyInstance } from 'fastify'
import type { DatabaseSync } from 'node:sqlite'
import { runInTransaction, type Answer, type OptionRow, type PollRow } from '../db.js'
import { cleanDescription, cleanName, cleanTitle, isValidDate, randomId } from '../validate.js'

export interface PollOptionDto {
  id: string
  date: string
}

export interface PollDto {
  id: string
  title: string
  description: string
  closed: boolean
  dates: PollOptionDto[]
}

export interface ResultsDto {
  poll: PollDto
  counts: Record<string, { yes: number; maybe: number; no: number }>
  participants: { name: string; answers: Record<string, Answer> }[]
}

const MAX_DATES = 50

export function tokenMatches(a: string, b: string): boolean {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB)
}

function getPoll(db: DatabaseSync, id: string): PollRow | undefined {
  return db.prepare('SELECT * FROM polls WHERE id = ?').get(id) as PollRow | undefined
}

function getOptions(db: DatabaseSync, pollId: string): OptionRow[] {
  return db
    .prepare('SELECT * FROM options WHERE poll_id = ? ORDER BY position')
    .all(pollId) as unknown as OptionRow[]
}

function toPollDto(poll: PollRow, options: OptionRow[]): PollDto {
  return {
    id: poll.id,
    title: poll.title,
    description: poll.description,
    closed: poll.closed === 1,
    dates: options.map((o) => ({ id: o.id, date: o.date })),
  }
}

function buildResults(db: DatabaseSync, poll: PollRow): ResultsDto {
  const options = getOptions(db, poll.id)
  const votes = db
    .prepare('SELECT * FROM votes WHERE poll_id = ? ORDER BY created_at')
    .all(poll.id) as unknown as { id: string; name: string; created_at: string }[]
  const participants = votes.map((vote) => {
    const answers: Record<string, Answer> = {}
    const rows = db
      .prepare('SELECT option_id, answer FROM answers WHERE vote_id = ?')
      .all(vote.id) as { option_id: string; answer: Answer }[]
    for (const row of rows) {
      answers[row.option_id] = row.answer
    }
    return { name: vote.name, answers }
  })
  const counts: Record<string, { yes: number; maybe: number; no: number }> = {}
  for (const option of options) {
    counts[option.id] = { yes: 0, maybe: 0, no: 0 }
  }
  for (const participant of participants) {
    for (const [optionId, answer] of Object.entries(participant.answers)) {
      if (counts[optionId]) {
        counts[optionId][answer] += 1
      }
    }
  }
  return { poll: toPollDto(poll, options), counts, participants }
}

function votedCookieName(pollId: string): string {
  return `voted_${pollId}`
}

export function registerPollRoutes(app: FastifyInstance, db: DatabaseSync) {
  app.post<{ Body: unknown }>('/api/polls', async (request, reply) => {
    const body = request.body as Record<string, unknown> | null
    const title = cleanTitle(body?.title)
    const description = cleanDescription(body?.description)
    const rawDates = body?.dates

    if (!title) {
      return reply.code(400).send({ error: 'A title (1-200 characters) is required.' })
    }
    if (!Array.isArray(rawDates) || rawDates.length < 1 || rawDates.length > MAX_DATES) {
      return reply.code(400).send({ error: `Provide between 1 and ${MAX_DATES} dates.` })
    }
    const uniqueDates = [...new Set(rawDates)]
    if (uniqueDates.length !== rawDates.length) {
      return reply.code(400).send({ error: 'Dates must be unique.' })
    }
    if (!uniqueDates.every(isValidDate)) {
      return reply.code(400).send({ error: 'Each date must be a valid date in YYYY-MM-DD format.' })
    }
    uniqueDates.sort()

    const pollId = randomId(9)
    const adminToken = randomId(18)
    const now = new Date().toISOString()

    const createPoll = () =>
      runInTransaction(db, () => {
        db.prepare(
          'INSERT INTO polls (id, admin_token, title, description, closed, created_at) VALUES (?, ?, ?, ?, 0, ?)',
        ).run(pollId, adminToken, title, description, now)
        const insertOption = db.prepare(
          'INSERT INTO options (id, poll_id, date, position) VALUES (?, ?, ?, ?)',
        )
        uniqueDates.forEach((date, position) => {
          insertOption.run(randomId(9), pollId, date, position)
        })
      })
    createPoll()

    return reply.code(201).send({ pollId, adminToken })
  })

  app.get<{ Params: { id: string } }>('/api/polls/:id', async (request, reply) => {
    const poll = getPoll(db, request.params.id)
    if (!poll) {
      return reply.code(404).send({ error: 'Poll not found.' })
    }
    return { poll: toPollDto(poll, getOptions(db, poll.id)) }
  })

  app.post<{ Params: { id: string }; Body: unknown }>(
    '/api/polls/:id/votes',
    async (request, reply) => {
      const poll = getPoll(db, request.params.id)
      if (!poll) {
        return reply.code(404).send({ error: 'Poll not found.' })
      }
      if (poll.closed === 1) {
        return reply.code(403).send({ error: 'This poll is closed. No further votes are accepted.' })
      }

      const body = request.body as Record<string, unknown> | null
      const name = cleanName(body?.name)
      if (!name) {
        return reply.code(400).send({ error: 'A name (1-100 characters) is required.' })
      }
      const answersInput = body?.answers
      if (typeof answersInput !== 'object' || answersInput === null) {
        return reply.code(400).send({ error: 'Answers are required.' })
      }
      const answers = answersInput as Record<string, unknown>

      const options = getOptions(db, poll.id)
      const optionIds = new Set(options.map((o) => o.id))
      for (const optionId of optionIds) {
        const value = answers[optionId]
        if (value !== 'yes' && value !== 'maybe' && value !== 'no') {
          return reply.code(400).send({ error: 'Every date needs an answer of yes, maybe or no.' })
        }
      }

      const voteId = randomId(9)
      const now = new Date().toISOString()

      try {
        runInTransaction(db, () => {
          db.prepare(
            'INSERT INTO votes (id, poll_id, name, created_at) VALUES (?, ?, ?, ?)',
          ).run(voteId, poll.id, name, now)
          const insertAnswer = db.prepare(
            'INSERT INTO answers (vote_id, option_id, answer) VALUES (?, ?, ?)',
          )
          for (const option of options) {
            insertAnswer.run(voteId, option.id, answers[option.id] as Answer)
          }
        })
      } catch (err) {
        if (
          err instanceof Error &&
          err.message.includes('UNIQUE constraint failed: votes.poll_id, votes.name')
        ) {
          return reply.code(409).send({
            error: `The name "${name}" has already voted in this poll. Votes are final.`,
          })
        }
        throw err
      }

      reply.setCookie(votedCookieName(poll.id), voteId, {
        path: '/',
        sameSite: 'lax',
        httpOnly: true,
      })
      return reply.code(201).send({ voteId })
    },
  )

  app.get<{ Params: { id: string } }>('/api/polls/:id/results', async (request, reply) => {
    const poll = getPoll(db, request.params.id)
    if (!poll) {
      return reply.code(404).send({ error: 'Poll not found.' })
    }
    if (poll.closed !== 1 && !request.cookies[votedCookieName(poll.id)]) {
      return reply
        .code(403)
        .send({ error: 'Results are hidden until you cast your own vote.' })
    }
    return buildResults(db, poll)
  })

  function requireAdmin(
    pollId: string,
    token: unknown,
  ): { poll: PollRow } | { reply: { code: number; body: { error: string } } } {
    const poll = getPoll(db, pollId)
    if (!poll) {
      return { reply: { code: 404, body: { error: 'Poll not found.' } } }
    }
    if (typeof token !== 'string' || !tokenMatches(token, poll.admin_token)) {
      return { reply: { code: 401, body: { error: 'Invalid admin token.' } } }
    }
    return { poll }
  }

  app.get<{ Params: { id: string }; Querystring: { token?: string } }>(
    '/api/admin/polls/:id',
    async (request, reply) => {
      const result = requireAdmin(request.params.id, request.query?.token)
      if ('reply' in result) {
        return reply.code(result.reply.code).send(result.reply.body)
      }
      return buildResults(db, result.poll)
    },
  )

  app.post<{ Params: { id: string }; Body: unknown }>(
    '/api/admin/polls/:id/close',
    async (request, reply) => {
      const body = request.body as Record<string, unknown> | null
      const result = requireAdmin(request.params.id, body?.token)
      if ('reply' in result) {
        return reply.code(result.reply.code).send(result.reply.body)
      }
      db.prepare('UPDATE polls SET closed = 1 WHERE id = ?').run(result.poll.id)
      return { closed: true }
    },
  )
}

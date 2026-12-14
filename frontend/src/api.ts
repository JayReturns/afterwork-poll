export type Answer = 'yes' | 'maybe' | 'no'

export interface PollOption {
  id: string
  date: string
}

export interface Poll {
  id: string
  title: string
  description: string
  closed: boolean
  dates: PollOption[]
}

export interface OptionCounts {
  yes: number
  maybe: number
  no: number
}

export interface Participant {
  name: string
  answers: Record<string, Answer>
}

export interface Results {
  poll: Poll
  counts: Record<string, OptionCounts>
  participants: Participant[]
}

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    credentials: 'same-origin',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  })
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(
      response.status,
      (body as { error?: string } | null)?.error ?? `Request failed (${response.status})`,
    )
  }
  return body as T
}

export interface CreatePollResponse {
  pollId: string
  adminToken: string
}

export function createPoll(title: string, description: string, dates: string[]) {
  return api<CreatePollResponse>('/api/polls', {
    method: 'POST',
    body: JSON.stringify({ title, description, dates }),
  })
}

export function getPoll(id: string) {
  return api<{ poll: Poll }>(`/api/polls/${id}`)
}

export function castVote(pollId: string, name: string, answers: Record<string, Answer>) {
  return api<{ voteId: string }>(`/api/polls/${pollId}/votes`, {
    method: 'POST',
    body: JSON.stringify({ name, answers }),
  })
}

/** Returns null when results are still hidden for this visitor (403). */
export async function getResults(pollId: string): Promise<Results | null> {
  try {
    return await api<Results>(`/api/polls/${pollId}/results`)
  } catch (err) {
    if (err instanceof ApiError && err.status === 403) {
      return null
    }
    throw err
  }
}

/** Returns null when the admin token is wrong (401). */
export async function getAdminResults(pollId: string, token: string): Promise<Results | null> {
  try {
    return await api<Results>(`/api/admin/polls/${pollId}?token=${encodeURIComponent(token)}`)
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      return null
    }
    throw err
  }
}

export function closePoll(pollId: string, token: string) {
  return api<{ closed: boolean }>(`/api/admin/polls/${pollId}/close`, {
    method: 'POST',
    body: JSON.stringify({ token }),
  })
}

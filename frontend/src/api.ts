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
  dates: Array<PollOption>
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
  participants: Array<Participant>
}

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  // Headers normalizes every HeadersInit shape (including array form),
  // which object spread would silently turn into index keys.
  const headers = new Headers(init?.headers)
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  const response = await fetch(url, {
    credentials: 'same-origin',
    ...init,
    headers,
  })
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(response.status, errorMessage(body, response.status))
  }
  return body as T
}

/** Reads the server's error message out of an untyped JSON body. */
function errorMessage(body: unknown, status: number): string {
  if (
    typeof body === 'object' &&
    body !== null &&
    'error' in body &&
    typeof body.error === 'string'
  ) {
    return body.error
  }
  return `Request failed (${status})`
}

export interface CreatePollResponse {
  pollId: string
  adminToken: string
}

export function createPoll(title: string, description: string, dates: Array<string>) {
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
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) {
      return null
    }
    throw error
  }
}

/** Returns null when the admin token is wrong (401). */
export async function getAdminResults(pollId: string, token: string): Promise<Results | null> {
  try {
    // The token travels in a header, never in the URL (which would leak
    // into logs, browser history and referrer headers).
    return await api<Results>(`/api/admin/polls/${pollId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return null
    }
    throw error
  }
}

export function closePoll(pollId: string, token: string) {
  return api<{ closed: boolean }>(`/api/admin/polls/${pollId}/close`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: '{}',
  })
}

export interface AdminPollSummary {
  id: string
  title: string
  description: string
  closed: boolean
  createdAt: string
  optionCount: number
  voteCount: number
}

/**
 * Admin overview endpoints. They have no permission check yet, mirroring
 * the backend routes under /api/admin/overview.
 */
export function searchOverviewPolls(search: string) {
  const params = new URLSearchParams()
  const trimmed = search.trim()
  if (trimmed) {
    params.set('search', trimmed)
  }
  const query = params.size > 0 ? `?${params.toString()}` : ''
  return api<{ polls: Array<AdminPollSummary> }>(`/api/admin/overview/polls${query}`)
}

export function getOverviewPollResults(pollId: string) {
  return api<Results>(`/api/admin/overview/polls/${pollId}/results`)
}

export function closeOverviewPoll(pollId: string) {
  return api<{ closed: boolean }>(`/api/admin/overview/polls/${pollId}/close`, {
    method: 'POST',
    body: '{}',
  })
}

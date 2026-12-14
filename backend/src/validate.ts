import { randomBytes } from 'node:crypto'

/** URL-safe random id (no underscores/dashes ambiguity). */
export function randomId(bytes = 12): string {
  return randomBytes(bytes)
    .toString('base64url')
    .replace(/[-_]/g, (c) => (c === '-' ? 'a' : 'b'))
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

/** True when the string is a real calendar date in YYYY-MM-DD form. */
export function isValidDate(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE_RE.test(value)) {
    return false
  }
  const parsed = new Date(`${value}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime())) {
    return false
  }
  return parsed.toISOString().slice(0, 10) === value
}

export function cleanName(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }
  const name = value.trim()
  if (name.length < 1 || name.length > 100) {
    return null
  }
  return name
}

export function cleanTitle(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }
  const title = value.trim()
  if (title.length < 1 || title.length > 200) {
    return null
  }
  return title
}

export function cleanDescription(value: unknown): string {
  if (typeof value !== 'string') {
    return ''
  }
  return value.trim().slice(0, 2000)
}

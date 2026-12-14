/** Formats a YYYY-MM-DD date string for display, e.g. "Sun, Feb 28, 2027". */
export function formatDate(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

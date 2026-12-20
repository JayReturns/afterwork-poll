import { i18n } from '@/plugins/i18n'

/** Maps app locales to the BCP 47 tags used for date formatting. */
const INTL_LOCALES: Record<string, string> = { en: 'en-US', de: 'de-DE' }

function intlLocale(): string {
  return INTL_LOCALES[i18n.global.locale.value] ?? 'en-US'
}

/** Formats a YYYY-MM-DD date string for display, e.g. "Sun, Feb 28, 2027". */
export function formatDate(date: string): string {
  return parseDate(date).toLocaleDateString(intlLocale(), {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

/**
 * Parses a YYYY-MM-DD string into a Date at local midnight.
 * Building from numeric fields keeps the calendar date intact in every time zone.
 */
export function parseDate(date: string): Date {
  const [year, month, day] = date.split('-').map(Number)
  if (year === undefined || month === undefined || day === undefined) {
    throw new Error(`Invalid date string: ${date}`)
  }
  return new Date(year, month - 1, day)
}

/**
 * Formats a Date as a YYYY-MM-DD string using its local calendar fields,
 * so a day picked on a calendar never shifts across time zones.
 */
export function toDateString(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/** Splits a YYYY-MM-DD string into localized day, month and year labels. */
export function formatDateParts(date: string): { day: string; month: string; year: string } {
  const parsed = parseDate(date)
  const locale = intlLocale()
  return {
    day: parsed.toLocaleDateString(locale, { day: 'numeric' }),
    month: parsed.toLocaleDateString(locale, { month: 'short' }),
    year: parsed.toLocaleDateString(locale, { year: 'numeric' }),
  }
}

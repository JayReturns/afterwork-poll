import { createI18n } from 'vue-i18n'
import de from '@/locales/de'
import en from '@/locales/en'
import type { MessageSchema } from '@/locales/en'

export type AppLocale = 'en' | 'de'

export const STORAGE_KEY = 'locale'

export const SUPPORTED_LOCALES: Array<{ value: AppLocale; title: string }> = [
  { value: 'en', title: 'English' },
  { value: 'de', title: 'Deutsch' },
]

/** The stored override wins; otherwise the browser language decides. */
function detectInitialLocale(): AppLocale {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'en' || stored === 'de') {
      return stored
    }
  } catch {
    // localStorage can be blocked; fall back to the browser language.
  }
  return navigator.language.toLowerCase().startsWith('de') ? 'de' : 'en'
}

export const initialLocale = detectInitialLocale()

export const i18n = createI18n<MessageSchema, AppLocale, false>({
  legacy: false,
  locale: initialLocale,
  fallbackLocale: 'en',
  messages: { en, de },
})

document.documentElement.lang = initialLocale

import { useI18n } from 'vue-i18n'
import { useLocale } from 'vuetify'
import { STORAGE_KEY, SUPPORTED_LOCALES } from '@/plugins/i18n'

/**
 * Language switching for the app bar dropdown. Keeps vue-i18n, Vuetify's
 * component locale (which also drives the date adapter) and the html lang
 * attribute in sync. Only explicit picks are persisted, so the browser
 * language keeps applying until the user chooses.
 */
export function useAppLocale() {
  const { locale } = useI18n()
  const vuetifyLocale = useLocale()

  function setLocale(value: string) {
    if (value !== 'en' && value !== 'de') {
      return
    }
    locale.value = value
    vuetifyLocale.current.value = value
    document.documentElement.lang = value
    try {
      localStorage.setItem(STORAGE_KEY, value)
    } catch {
      // Persistence is best-effort; the in-memory locale still applies.
    }
  }

  return { locale, locales: SUPPORTED_LOCALES, setLocale }
}

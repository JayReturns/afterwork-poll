import '@mdi/font/css/materialdesignicons.css'
import 'vuetify/styles'

import { createVuetify } from 'vuetify'
import type { ThemeDefinition } from 'vuetify'
import { de as vuetifyDe, en as vuetifyEn } from 'vuetify/locale'
import { initialLocale } from './i18n'

const light: ThemeDefinition = {
  dark: false,
  colors: {
    primary: '#4f46e5',
    'primary-darken-1': '#4338ca',
    'on-primary': '#ffffff',
    secondary: '#0ea5e9',
    background: '#f3f4fb',
    surface: '#ffffff',
    'on-surface': '#1b1c22',
    'on-background': '#1b1c22',
    'surface-variant': '#e8eaf8',
    'on-surface-variant': '#5b5e6b',
    error: '#d32f2f',
    warning: '#ef6c00',
    success: '#2e7d32',
  },
}

const dark: ThemeDefinition = {
  dark: true,
  colors: {
    primary: '#818cf8',
    'primary-darken-1': '#a5b4fc',
    'on-primary': '#111136',
    secondary: '#38bdf8',
    background: '#0f1117',
    surface: '#1a1d26',
    'on-surface': '#e5e7f0',
    'on-background': '#e5e7f0',
    'surface-variant': '#252938',
    'on-surface-variant': '#a2a6b5',
    error: '#f87171',
    warning: '#fbbf24',
    success: '#4ade80',
  },
}

/** The stored override wins; otherwise the app follows the system. */
function initialThemeName(): 'light' | 'dark' | 'system' {
  try {
    const stored = localStorage.getItem('color-scheme')
    if (stored === 'light' || stored === 'dark') {
      return stored
    }
  } catch {
    // localStorage can be blocked; fall back to the system preference.
  }
  return 'system'
}

export default createVuetify({
  locale: {
    locale: initialLocale,
    fallback: 'en',
    messages: { en: vuetifyEn, de: vuetifyDe },
  },
  theme: {
    defaultTheme: initialThemeName(),
    themes: {
      light,
      dark,
    },
  },
  defaults: {
    VCard: {
      rounded: 'lg',
      elevation: 2,
    },
    VBtn: {
      rounded: 'xl',
    },
    VChip: {
      rounded: 'xl',
    },
  },
})

import '@mdi/font/css/materialdesignicons.css'
import 'vuetify/styles'

import { createVuetify } from 'vuetify'
import type { ThemeDefinition } from 'vuetify'
import { md3 } from 'vuetify/blueprints'
import { de as vuetifyDe, en as vuetifyEn } from 'vuetify/locale'
import { initialLocale } from './i18n'

/**
 * Material Design 3 baseline color scheme (the Material Theme Builder
 * default), plus success/warning/info roles derived in the same tonal
 * pattern (role = tone 40 light / 80 dark, container = tone 90 / 30,
 * on-container = tone 10 / 90).
 *
 * Vuetify role mapping onto the MD3 roles:
 * - `background` (app canvas)        -> MD3 `surface`
 * - `surface` (cards, dialogs, ...)  -> MD3 `surface-container-low`
 * - `surface-light` (menus, bars)    -> MD3 `surface-container-high`
 * - `surface-bright` (switch track)  -> MD3 `surface-bright`
 */
const light: ThemeDefinition = {
  dark: false,
  colors: {
    primary: '#6750a4',
    'on-primary': '#ffffff',
    'primary-container': '#eaddff',
    'on-primary-container': '#21005d',
    secondary: '#625b71',
    'on-secondary': '#ffffff',
    'secondary-container': '#e8def8',
    'on-secondary-container': '#1d192b',
    tertiary: '#7d5260',
    'on-tertiary': '#ffffff',
    'tertiary-container': '#ffd8e4',
    'on-tertiary-container': '#31111d',
    error: '#b3261e',
    'on-error': '#ffffff',
    'error-container': '#f9dedc',
    'on-error-container': '#410e0b',
    background: '#fef7ff',
    'on-background': '#1d1b20',
    surface: '#f7f2fa',
    'on-surface': '#1d1b20',
    'surface-variant': '#e7e0ec',
    'on-surface-variant': '#49454f',
    'surface-bright': '#fef7ff',
    'on-surface-bright': '#1d1b20',
    'surface-light': '#ece6f0',
    'on-surface-light': '#1d1b20',
    'surface-dim': '#ded8e1',
    'surface-container-lowest': '#ffffff',
    'surface-container-low': '#f7f2fa',
    'surface-container': '#f3edf7',
    'surface-container-high': '#ece6f0',
    'surface-container-highest': '#e6e0e9',
    outline: '#79747e',
    'outline-variant': '#cac4d0',
    'inverse-surface': '#322f35',
    'inverse-on-surface': '#f5eff7',
    'inverse-primary': '#d0bcff',
    success: '#3a6b35',
    'on-success': '#ffffff',
    'success-container': '#bef2b5',
    'on-success-container': '#0a2108',
    warning: '#7a5d00',
    'on-warning': '#ffffff',
    'warning-container': '#ffdf9b',
    'on-warning-container': '#261a00',
    info: '#00658f',
    'on-info': '#ffffff',
    'info-container': '#c7e7ff',
    'on-info-container': '#001e2d',
  },
  variables: {
    // MD3 dividers and borders are outline-variant at full opacity.
    'border-color': '#cac4d0',
    'border-opacity': 1,
  },
}

const dark: ThemeDefinition = {
  dark: true,
  colors: {
    primary: '#d0bcff',
    'on-primary': '#381e72',
    'primary-container': '#4f378b',
    'on-primary-container': '#eaddff',
    secondary: '#ccc2dc',
    'on-secondary': '#332d41',
    'secondary-container': '#4a4458',
    'on-secondary-container': '#e8def8',
    tertiary: '#efb8c8',
    'on-tertiary': '#492532',
    'tertiary-container': '#633b48',
    'on-tertiary-container': '#ffd8e4',
    error: '#f2b8b5',
    'on-error': '#601410',
    'error-container': '#8c1d18',
    'on-error-container': '#f9dedc',
    background: '#141218',
    'on-background': '#e6e0e9',
    surface: '#1d1b20',
    'on-surface': '#e6e0e9',
    'surface-variant': '#49454f',
    'on-surface-variant': '#cac4d0',
    'surface-bright': '#3b383e',
    'on-surface-bright': '#e6e0e9',
    'surface-light': '#2b2930',
    'on-surface-light': '#e6e0e9',
    'surface-dim': '#141218',
    'surface-container-lowest': '#0f0d13',
    'surface-container-low': '#1d1b20',
    'surface-container': '#211f26',
    'surface-container-high': '#2b2930',
    'surface-container-highest': '#36343b',
    outline: '#938f99',
    'outline-variant': '#49454f',
    'inverse-surface': '#e6e0e9',
    'inverse-on-surface': '#322f35',
    'inverse-primary': '#6750a4',
    success: '#a2d39b',
    'on-success': '#1b3717',
    'success-container': '#27562b',
    'on-success-container': '#bef2b5',
    warning: '#f5be48',
    'on-warning': '#402d00',
    'warning-container': '#5c4300',
    'on-warning-container': '#ffdf9b',
    info: '#8ccff5',
    'on-info': '#00344c',
    'info-container': '#004a70',
    'on-info-container': '#c7e7ff',
  },
  variables: {
    'border-color': '#49454f',
    'border-opacity': 1,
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
  // The official Material Design 3 blueprint: MD3 component defaults,
  // the MDI icon set and the MD3 baseline theme. Options below merge
  // over the blueprint and win on conflict.
  blueprint: md3,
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
    // MD3 high-emphasis buttons are filled (solid color, no shadow);
    // Vuetify's built-in default variant is 'elevated'.
    // Rounding convention: buttons use the MD3 full shape (pill at every
    // size, which also makes icon buttons circular); every other component
    // uses the `lg` step (8px), overriding the blueprint's `xl` on the picker.
    VBtn: {
      variant: 'flat',
      rounded: 'pill',
    },
    VTextField: {
      rounded: 'lg',
    },
    VTextarea: {
      rounded: 'lg',
    },
    VSelect: {
      rounded: 'lg',
    },
    VAlert: {
      rounded: 'lg',
    },
    VDatePicker: {
      rounded: 'lg',
    },
    // Rounds overlay surfaces such as the select dropdown menu.
    VSheet: {
      rounded: 'lg',
    },
    // MD3 chips have an 8dp corner radius; Vuetify's `lg` step is 8px.
    VChip: {
      rounded: 'lg',
    },
  },
})

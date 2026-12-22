<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { RouterView, useRouter } from 'vue-router'
import { useAppLocale } from '@/composables/useAppLocale'
import { useAuth } from '@/composables/useAuth'
import { useThemeToggle } from '@/composables/useThemeToggle'

const { t } = useI18n()
const { isDark, toggle } = useThemeToggle()
const { locale, locales, setLocale } = useAppLocale()
const { state: authState, logout } = useAuth()
const router = useRouter()
const appVersion = import.meta.env.VITE_APP_VERSION

async function signOut() {
  try {
    await logout()
    await router.push('/')
  } catch {
    // Keep the current page when the logout request fails.
  }
}
</script>

<template>
  <v-app>
    <v-app-bar color="surface">
      <v-container class="mx-auto d-flex align-center py-0">
        <router-link to="/" class="brand-link d-inline-flex align-center text-decoration-none">
          <v-icon
            icon="mdi-calendar-check"
            color="primary"
            size="28"
            aria-hidden="true"
            class="mr-3"
          />
          <span class="text-title-large font-weight-bold d-none d-sm-inline"> Date Poll </span>
        </router-link>

        <v-spacer />

        <span
          v-if="authState?.user"
          class="text-body-medium text-medium-emphasis d-none d-md-inline mr-1"
          :title="t('auth.signedInAs', { name: authState.user.email || authState.user.name })"
        >
          {{ authState.user.name }}
        </span>
        <v-btn
          v-if="authState?.user"
          icon="mdi-logout"
          variant="text"
          class="mr-2"
          :aria-label="t('auth.signOut')"
          @click="signOut"
        />
        <v-btn variant="tonal" color="primary" to="/" prepend-icon="mdi-plus" class="mr-2">
          {{ t('app.newPoll') }}
        </v-btn>
        <v-select
          :model-value="locale"
          :items="locales"
          item-title="title"
          item-value="value"
          density="compact"
          hide-details
          :aria-label="t('app.language')"
          class="language-select mr-2"
          @update:model-value="setLocale"
        />
        <v-btn
          :icon="isDark ? 'mdi-weather-sunny' : 'mdi-weather-night'"
          variant="text"
          class="theme-toggle"
          :aria-label="isDark ? t('app.toLightTheme') : t('app.toDarkTheme')"
          @click="toggle"
        />
      </v-container>
    </v-app-bar>

    <v-main>
      <v-container class="app-container py-8">
        <RouterView />
      </v-container>

      <v-footer
        class="flex-column align-center justify-center text-body-medium text-medium-emphasis"
      >
        <span>{{ t('app.tagline') }}</span>
        <span class="text-body-small">
          {{ t('app.version', { version: appVersion }) }}
        </span>
      </v-footer>
    </v-main>
  </v-app>
</template>

<style scoped>
.brand-link {
  color: rgb(var(--v-theme-on-surface));
}

/* MD3 top app bar action icons use on-surface-variant. The color prop
   cannot express on-* roles, so set it from the theme token directly. */
.theme-toggle {
  color: rgb(var(--v-theme-on-surface-variant));
}

.app-container {
  max-width: 1100px;
}

.language-select {
  max-width: 8.5rem;
  flex: 0 1 auto;
}
</style>

<script setup lang="ts">
import { RouterView } from 'vue-router'
import { useThemeToggle } from '@/composables/useThemeToggle'

const { isDark, toggle } = useThemeToggle()
</script>

<template>
  <v-app>
    <v-app-bar color="surface" border elevation="0">
      <v-container class="mx-auto d-flex align-center py-0">
        <router-link to="/" class="brand-link d-inline-flex align-center text-decoration-none">
          <v-icon
            icon="mdi-calendar-check"
            color="primary"
            size="28"
            aria-hidden="true"
            class="mr-3"
          />
          <span class="text-title-large font-weight-bold"> Date Poll </span>
        </router-link>

        <v-spacer />

        <v-btn variant="tonal" color="primary" to="/" prepend-icon="mdi-plus" class="mr-2">
          New poll
        </v-btn>
        <v-btn
          :icon="isDark ? 'mdi-weather-sunny' : 'mdi-weather-night'"
          variant="text"
          :aria-label="isDark ? 'Switch to light theme' : 'Switch to dark theme'"
          @click="toggle"
        />
      </v-container>
    </v-app-bar>

    <v-main>
      <v-container class="py-8" style="max-width: 1100px">
        <RouterView />
      </v-container>

      <v-footer class="text-body-medium text-medium-emphasis" style="justify-content: center">
        Date Poll — pick a date together
      </v-footer>
    </v-main>
  </v-app>
</template>

<style scoped>
.brand-link {
  color: rgb(var(--v-theme-on-surface));
}
</style>

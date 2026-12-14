<script setup lang="ts">
import { RouterView } from 'vue-router'
import { useThemeToggle } from '@/composables/useThemeToggle'

const { isDark, toggle } = useThemeToggle()
</script>

<template>
  <v-app>
    <v-app-bar color="primary" elevation="0">
      <v-container class="mx-auto d-flex align-center py-0">
        <router-link to="/" class="d-flex align-center text-decoration-none text-white">
          <v-avatar color="white" size="36" icon="mdi-calendar-check" class="mr-3" />
          <span class="text-h6 font-weight-bold">Date Poll</span>
        </router-link>

        <v-spacer />

        <v-btn
          variant="text"
          color="white"
          to="/"
          prepend-icon="mdi-plus-circle-outline"
          class="mr-1"
        >
          New poll
        </v-btn>
        <v-btn
          :icon="isDark ? 'mdi-weather-sunny' : 'mdi-weather-night'"
          variant="text"
          color="white"
          :aria-label="isDark ? 'Switch to light theme' : 'Switch to dark theme'"
          @click="toggle"
        />
      </v-container>
    </v-app-bar>

    <v-main>
      <v-container class="py-8" style="max-width: 1100px">
        <RouterView />
      </v-container>

      <v-footer class="text-body-2 text-medium-emphasis" style="justify-content: center">
        Date Poll — pick a date together
      </v-footer>
    </v-main>
  </v-app>
</template>

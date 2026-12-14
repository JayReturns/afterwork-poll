<script setup lang="ts">
import { RouterView } from 'vue-router'
</script>

<template>
  <v-app>
    <v-app-bar flat>
      <v-container class="mx-auto d-flex align-center gap-4">
        <v-avatar color="primary" icon="mdi-calendar-check" />
        <span class="text-h6">Date Poll</span>

        <v-spacer />

        <v-btn variant="text" to="/"> New poll </v-btn>
      </v-container>
    </v-app-bar>

    <v-main>
      <v-container>
        <RouterView />
      </v-container>
    </v-main>
  </v-app>
</template>

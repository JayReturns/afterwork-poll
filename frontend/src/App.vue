<script setup lang="ts">
import { RouterView } from 'vue-router'
</script>

<template>
  <v-app>
    <v-app-bar flat>
      <v-container class="mx-auto d-flex align-center gap-4">
        <v-avatar color="primary" icon="mdi-vuejs" />
        <span class="text-h6">App</span>

        <v-spacer />

        <v-btn variant="text" to="/">Home</v-btn>
        <v-btn variant="text" to="/about">About</v-btn>
      </v-container>
    </v-app-bar>

    <v-main>
      <v-container>
        <RouterView />
      </v-container>
    </v-main>
  </v-app>
</template>

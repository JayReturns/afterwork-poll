<script setup lang="ts">
import { onMounted, ref } from 'vue'

interface HelloResponse {
  message: string
}

const message = ref<string>('')
const error = ref<string>('')
const loading = ref(true)

onMounted(async () => {
  try {
    const response = await fetch('/api/hello')
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }
    message.value = ((await response.json()) as HelloResponse).message
  } catch (err) {
    error.value = err instanceof Error ? err.message : String(err)
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <v-row justify="center">
    <v-col cols="12" md="6">
      <v-card :loading="loading">
        <v-card-title>Backend check</v-card-title>
        <v-card-text>
          <v-alert
            v-if="error"
            type="error"
            :text="`Could not reach the backend: ${error}`"
          />
          <p v-else-if="message" class="text-body-1">
            {{ message }}
          </p>
          <p v-else class="text-body-1">Loading…</p>
        </v-card-text>
      </v-card>
    </v-col>
  </v-row>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ApiError, closePoll, getAdminResults, type Results } from '@/api'
import ResultsTable from '@/components/ResultsTable.vue'

const route = useRoute()
const pollId = route.params.pollId as string
const token = route.params.token as string

const loading = ref(true)
const results = ref<Results | null>(null)
const notFound = ref(false)
const invalidToken = ref(false)
const errorMessage = ref('')
const showCloseDialog = ref(false)
const closing = ref(false)
const copiedPollLink = ref(false)

const pollLink = computed(
  () => `${window.location.origin}/poll/${results.value?.poll.id ?? pollId}`,
)

const participantCount = computed(() => results.value?.participants.length ?? 0)

async function load() {
  loading.value = true
  try {
    const data = await getAdminResults(pollId, token)
    if (data === null) {
      invalidToken.value = true
    } else {
      results.value = data
    }
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      notFound.value = true
    } else {
      errorMessage.value = err instanceof ApiError ? err.message : 'Could not load the poll.'
    }
  } finally {
    loading.value = false
  }
}

async function confirmClose() {
  closing.value = true
  errorMessage.value = ''
  try {
    await closePoll(pollId, token)
    showCloseDialog.value = false
    await load()
  } catch (err) {
    errorMessage.value = err instanceof ApiError ? err.message : 'Could not close the poll.'
  } finally {
    closing.value = false
  }
}

async function copyPollLink() {
  try {
    await navigator.clipboard.writeText(pollLink.value)
    copiedPollLink.value = true
    setTimeout(() => (copiedPollLink.value = false), 2000)
  } catch {
    errorMessage.value = 'Could not copy to clipboard.'
  }
}

onMounted(load)
</script>

<template>
  <v-row class="justify-center">
    <v-col cols="12" md="10" lg="8">
      <p role="status" class="visually-hidden">
        {{ loading ? 'Loading poll.' : '' }}
      </p>

      <v-skeleton-loader
        v-if="loading"
        aria-busy="true"
        type="heading, sentences, article"
        class="mx-auto"
      />

      <v-alert
        v-else-if="notFound"
        type="error"
        variant="tonal"
        prominent
        icon="mdi-calendar-remove"
        text="This poll does not exist. Check the admin link."
      />

      <v-alert
        v-else-if="invalidToken"
        type="error"
        variant="tonal"
        prominent
        icon="mdi-shield-off-outline"
        text="This admin link is invalid. Check that you copied it fully."
      />

      <template v-else-if="results">
        <v-chip
          :color="results.poll.closed ? 'grey' : 'success'"
          variant="tonal"
          size="small"
          label
          class="mb-3"
        >
          <v-icon
            :icon="results.poll.closed ? 'mdi-lock' : 'mdi-circle-small'"
            aria-hidden="true"
            size="14"
            start
          />
          {{ results.poll.closed ? 'Closed' : 'Open for votes' }}
        </v-chip>
        <v-chip variant="tonal" size="small" label color="primary" class="mb-3 ml-2">
          <v-icon icon="mdi-account-group" aria-hidden="true" size="14" start />
          {{ participantCount }} {{ participantCount === 1 ? 'voter' : 'voters' }}
        </v-chip>

        <h1 class="text-headline-large font-weight-bold mb-2">
          {{ results.poll.title }}
        </h1>
        <p v-if="results.poll.description" class="text-body-large text-medium-emphasis mb-6">
          {{ results.poll.description }}
        </p>

        <v-card class="mb-4">
          <v-card-title class="d-flex align-center">
            <v-icon icon="mdi-chart-box-outline" aria-hidden="true" class="mr-2" />
            Results
          </v-card-title>
          <v-card-text>
            <ResultsTable :results="results" />
          </v-card-text>
        </v-card>

        <v-card>
          <v-card-title class="d-flex align-center">
            <v-icon icon="mdi-cog-outline" aria-hidden="true" class="mr-2" />
            Manage
          </v-card-title>
          <v-card-text class="d-flex flex-wrap gap-3">
            <v-btn
              :color="copiedPollLink ? 'success' : 'primary'"
              variant="tonal"
              :aria-label="copiedPollLink ? 'Copied' : 'Copy the participant link'"
              @click="copyPollLink"
            >
              <v-icon
                :icon="copiedPollLink ? 'mdi-check' : 'mdi-link-variant'"
                aria-hidden="true"
                start
              />
              {{ copiedPollLink ? 'Copied' : 'Copy participant link' }}
            </v-btn>
            <v-btn
              color="error"
              variant="tonal"
              :disabled="results.poll.closed"
              @click="showCloseDialog = true"
            >
              <v-icon icon="mdi-lock" aria-hidden="true" start />
              Close poll
            </v-btn>
          </v-card-text>
        </v-card>

        <v-alert
          v-if="errorMessage"
          type="error"
          variant="tonal"
          class="mt-4"
          :text="errorMessage"
        />

        <v-dialog v-model="showCloseDialog" max-width="480">
          <v-card>
            <v-card-title>Close this poll?</v-card-title>
            <v-card-text>
              Once closed, no further votes are accepted and the results become visible to everyone
              with the poll link. This cannot be undone.
            </v-card-text>
            <v-card-actions>
              <v-spacer />
              <v-btn variant="text" @click="showCloseDialog = false"> Cancel </v-btn>
              <v-btn color="error" variant="flat" :loading="closing" @click="confirmClose">
                Close poll
              </v-btn>
            </v-card-actions>
          </v-card>
        </v-dialog>
      </template>
    </v-col>
  </v-row>
</template>

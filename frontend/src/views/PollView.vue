<script setup lang="ts">
import { computed, onMounted, reactive, ref, useTemplateRef } from 'vue'
import { useRoute } from 'vue-router'
import {
  ApiError,
  castVote,
  getPoll,
  getResults,
  type Answer,
  type Poll,
  type Results,
} from '@/api'
import ResultsTable from '@/components/ResultsTable.vue'
import VoteRow from '@/components/VoteRow.vue'

const route = useRoute()
const pollId = route.params.id as string

const loading = ref(true)
const poll = ref<Poll | null>(null)
const results = ref<Results | null>(null)
const notFound = ref(false)
const loadError = ref('')
const voteError = ref('')
const attemptedSubmit = ref(false)
const submitting = ref(false)
const justVoted = ref(false)

const name = ref('')
const nameField = useTemplateRef<HTMLInputElement>('nameField')
const answers = reactive<Record<string, Answer | undefined>>({})

const unanswered = computed(
  () => poll.value?.dates.filter((option) => answers[option.id] === undefined) ?? [],
)

const canVote = computed(() => poll.value !== null && !poll.value.closed && results.value === null)

async function submitVote() {
  if (!poll.value) {
    return
  }
  attemptedSubmit.value = true
  voteError.value = ''

  if (name.value.trim().length < 1) {
    voteError.value = 'Please enter your name.'
    nameField.value?.focus()
    return
  }
  if (unanswered.value.length > 0) {
    voteError.value = `Please answer every date (${unanswered.value.length} left).`
    return
  }

  submitting.value = true
  try {
    await castVote(pollId, name.value.trim(), { ...answers } as Record<string, Answer>)
    justVoted.value = true
    results.value = await getResults(pollId)
  } catch (err) {
    voteError.value = err instanceof ApiError ? err.message : 'Could not submit your vote.'
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  try {
    const response = await getPoll(pollId)
    poll.value = response.poll
    results.value = await getResults(pollId)
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      notFound.value = true
    } else {
      loadError.value = err instanceof ApiError ? err.message : 'Could not load the poll.'
    }
  } finally {
    loading.value = false
  }
})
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
        text="This poll does not exist. Check the link and try again."
      />

      <v-alert v-else-if="loadError" type="error" variant="tonal" :text="loadError" />

      <template v-else-if="poll">
        <v-chip
          :color="poll.closed ? 'grey' : 'success'"
          variant="tonal"
          size="small"
          label
          class="mb-3"
        >
          <v-icon
            :icon="poll.closed ? 'mdi-lock' : 'mdi-circle-small'"
            aria-hidden="true"
            size="14"
            start
          />
          {{ poll.closed ? 'Closed' : 'Open for votes' }}
        </v-chip>

        <h1 class="text-headline-large font-weight-bold mb-2">
          {{ poll.title }}
        </h1>
        <p v-if="poll.description" class="text-body-large text-medium-emphasis mb-6">
          {{ poll.description }}
        </p>

        <v-alert
          v-if="justVoted"
          type="success"
          variant="tonal"
          role="status"
          prominent
          icon="mdi-check-circle"
          class="mb-6"
        >
          Thanks for voting! Your vote is final. Here are the current results:
        </v-alert>

        <template v-if="canVote">
          <form novalidate class="mb-6" @submit.prevent="submitVote">
            <v-card class="mb-4">
              <v-card-text>
                <v-text-field
                  ref="nameField"
                  v-model="name"
                  label="Your name"
                  variant="outlined"
                  density="comfortable"
                  autocomplete="name"
                  :error-messages="
                    attemptedSubmit && name.trim().length < 1 ? ['Please enter your name.'] : []
                  "
                  class="mb-4"
                />

                <VoteRow
                  v-for="option in poll.dates"
                  :key="option.id"
                  :option-id="option.id"
                  :date="option.date"
                  v-model="answers[option.id]"
                  :error="attemptedSubmit && answers[option.id] === undefined"
                />
              </v-card-text>
              <v-card-actions class="px-4 pb-4">
                <v-btn
                  type="submit"
                  color="primary"
                  size="large"
                  min-width="200"
                  :loading="submitting"
                >
                  <v-icon icon="mdi-send" aria-hidden="true" start />
                  Submit vote
                </v-btn>
              </v-card-actions>
            </v-card>

            <v-alert v-if="voteError" type="error" variant="tonal" role="alert" :text="voteError" />
            <p class="text-body-medium text-medium-emphasis mt-4">
              Results stay hidden until you vote, and each person can vote only once.
            </p>
          </form>
        </template>

        <template v-else-if="results">
          <v-alert
            v-if="!poll.closed && !justVoted"
            type="info"
            variant="tonal"
            class="mb-6"
            text="You have already voted in this poll, so you can see the results."
          />
          <v-alert
            v-else-if="poll.closed && !justVoted"
            type="info"
            variant="tonal"
            class="mb-6"
            text="This poll is closed. These are the final results."
          />

          <v-card>
            <v-card-title class="d-flex align-center">
              <v-icon icon="mdi-chart-box-outline" aria-hidden="true" class="mr-2" />
              Results
            </v-card-title>
            <v-card-text>
              <ResultsTable :results="results" />
            </v-card-text>
          </v-card>
        </template>
      </template>
    </v-col>
  </v-row>
</template>

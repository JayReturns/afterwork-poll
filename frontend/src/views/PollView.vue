<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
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
import { formatDate } from '@/format'
import ResultsTable from '@/components/ResultsTable.vue'

const route = useRoute()
const pollId = route.params.id as string

const loading = ref(true)
const poll = ref<Poll | null>(null)
const results = ref<Results | null>(null)
const notFound = ref(false)
const errorMessage = ref('')
const submitting = ref(false)
const justVoted = ref(false)

const name = ref('')
const answers = reactive<Record<string, Answer>>({})

const canVote = computed(() => poll.value !== null && !poll.value.closed && results.value === null)

function setAnswer(optionId: string, answer: Answer) {
  answers[optionId] = answer
}

function answerMeta(optionId: string) {
  return [
    { value: 'yes' as Answer, label: 'Yes', icon: 'mdi-check', color: 'success' },
    { value: 'maybe' as Answer, label: 'Maybe', icon: 'mdi-help', color: 'warning' },
    { value: 'no' as Answer, label: 'No', icon: 'mdi-close', color: 'error' },
  ].map((meta) => ({
    ...meta,
    selected: answers[optionId] === meta.value,
  }))
}

async function submitVote() {
  if (!poll.value) {
    return
  }
  errorMessage.value = ''
  if (name.value.trim().length < 1) {
    errorMessage.value = 'Please enter your name.'
    return
  }
  submitting.value = true
  try {
    await castVote(pollId, name.value.trim(), { ...answers })
    justVoted.value = true
    results.value = await getResults(pollId)
  } catch (err) {
    errorMessage.value = err instanceof ApiError ? err.message : 'Could not submit your vote.'
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  try {
    const response = await getPoll(pollId)
    poll.value = response.poll
    for (const option of poll.value.dates) {
      answers[option.id] = 'no'
    }
    results.value = await getResults(pollId)
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      notFound.value = true
    } else {
      errorMessage.value = err instanceof ApiError ? err.message : 'Could not load the poll.'
    }
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <v-row justify="center">
    <v-col cols="12" md="10" lg="8">
      <v-progress-circular v-if="loading" indeterminate class="d-block mx-auto mt-8" />

      <v-alert v-else-if="notFound" type="error" text="This poll does not exist. Check the link." />

      <template v-else-if="poll">
        <h1 class="text-h4 mb-1">
          {{ poll.title }}
        </h1>
        <p v-if="poll.description" class="text-body-1 mb-2">
          {{ poll.description }}
        </p>
        <v-chip :color="poll.closed ? 'grey' : 'success'" :variant="'tonal'" class="mb-4">
          {{ poll.closed ? 'Closed' : 'Open' }}
        </v-chip>

        <v-alert
          v-if="justVoted"
          type="success"
          variant="tonal"
          class="mb-4"
          text="Thanks for voting! Your vote is final. Here are the current results:"
        />

        <template v-if="canVote">
          <v-card class="mb-4">
            <v-card-text>
              <v-text-field
                v-model="name"
                label="Your name"
                variant="outlined"
                density="comfortable"
                class="mb-6"
              />

              <div
                v-for="option in poll.dates"
                :key="option.id"
                class="d-flex align-center flex-wrap gap-3 mb-3"
              >
                <div class="text-body-1" style="min-width: 220px">
                  {{ formatDate(option.date) }}
                </div>
                <v-btn
                  v-for="meta in answerMeta(option.id)"
                  :key="meta.value"
                  :variant="meta.selected ? 'flat' : 'outlined'"
                  :color="meta.color"
                  size="small"
                  @click="setAnswer(option.id, meta.value)"
                >
                  <v-icon :icon="meta.icon" start />
                  {{ meta.label }}
                </v-btn>
              </div>

              <v-alert v-if="errorMessage" type="error" class="mt-4" :text="errorMessage" />
            </v-card-text>
            <v-card-actions>
              <v-btn
                color="primary"
                variant="flat"
                size="large"
                :loading="submitting"
                @click="submitVote"
              >
                Submit vote
              </v-btn>
            </v-card-actions>
          </v-card>
          <p class="text-body-2 text-medium-emphasis">
            Results stay hidden until you vote, and each person can vote only once.
          </p>
        </template>

        <template v-else-if="results">
          <v-alert
            v-if="!poll.closed && !justVoted"
            type="info"
            variant="tonal"
            class="mb-4"
            text="You have already voted in this poll, so you can see the results."
          />
          <v-card>
            <v-card-title>Results</v-card-title>
            <v-card-text>
              <ResultsTable :results="results" />
            </v-card-text>
          </v-card>
        </template>
      </template>
    </v-col>
  </v-row>
</template>

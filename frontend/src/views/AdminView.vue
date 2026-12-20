<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { ApiError, closePoll, getAdminResults } from '@/api'
import type { Results } from '@/api'
import ResultsTable from '@/components/ResultsTable.vue'

const { t } = useI18n()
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
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      notFound.value = true
    } else {
      errorMessage.value = error instanceof ApiError ? error.message : t('admin.loadFailed')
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
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : t('admin.closeFailed')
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
    errorMessage.value = t('admin.copyFailed')
  }
}

onMounted(load)
</script>

<template>
  <v-row class="justify-center">
    <v-col cols="12" md="10" lg="8">
      <p role="status" class="visually-hidden">
        {{ loading ? t('common.loadingPoll') : '' }}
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
        :text="t('admin.notFound')"
      />

      <v-alert
        v-else-if="invalidToken"
        type="error"
        variant="tonal"
        prominent
        icon="mdi-shield-off-outline"
        :text="t('admin.invalidToken')"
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
          {{ results.poll.closed ? t('common.closed') : t('common.openForVotes') }}
        </v-chip>
        <v-chip variant="tonal" size="small" label color="primary" class="mb-3 ml-2">
          <v-icon icon="mdi-account-group" aria-hidden="true" size="14" start />
          {{ participantCount }}
          {{ t(participantCount === 1 ? 'admin.voter' : 'admin.voters') }}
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
            {{ t('common.results') }}
          </v-card-title>
          <v-card-text>
            <ResultsTable :results="results" />
          </v-card-text>
        </v-card>

        <v-card>
          <v-card-title class="d-flex align-center">
            <v-icon icon="mdi-cog-outline" aria-hidden="true" class="mr-2" />
            {{ t('admin.manage') }}
          </v-card-title>
          <v-card-text class="d-flex flex-wrap gap-3">
            <v-btn
              :color="copiedPollLink ? 'success' : 'primary'"
              variant="tonal"
              :aria-label="copiedPollLink ? t('common.copied') : t('admin.copyParticipantLinkAria')"
              @click="copyPollLink"
            >
              <v-icon
                :icon="copiedPollLink ? 'mdi-check' : 'mdi-link-variant'"
                aria-hidden="true"
                start
              />
              {{ copiedPollLink ? t('common.copied') : t('admin.copyParticipantLink') }}
            </v-btn>
            <v-btn
              color="error"
              variant="tonal"
              :disabled="results.poll.closed"
              @click="showCloseDialog = true"
            >
              <v-icon icon="mdi-lock" aria-hidden="true" start />
              {{ t('admin.closePoll') }}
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
            <v-card-title>{{ t('admin.closeDialogTitle') }}</v-card-title>
            <v-card-text>
              {{ t('admin.closeDialogText') }}
            </v-card-text>
            <v-card-actions>
              <v-spacer />
              <v-btn variant="text" @click="showCloseDialog = false">
                {{ t('common.cancel') }}
              </v-btn>
              <v-btn color="error" variant="flat" :loading="closing" @click="confirmClose">
                {{ t('admin.closePoll') }}
              </v-btn>
            </v-card-actions>
          </v-card>
        </v-dialog>
      </template>
    </v-col>
  </v-row>
</template>

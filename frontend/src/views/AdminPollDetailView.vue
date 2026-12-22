<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { ApiError, closeOverviewPoll, getOverviewPollResults } from '@/api'
import type { Results } from '@/api'
import ResultsTable from '@/components/ResultsTable.vue'
import { useAuth } from '@/composables/useAuth'

const { t } = useI18n()
const route = useRoute()
const { ensureLoaded } = useAuth()
const pollId = route.params.id as string

const loading = ref(true)
const results = ref<Results | null>(null)
const notFound = ref(false)
const notConfigured = ref(false)
const errorMessage = ref('')
const showCloseDialog = ref(false)
const closing = ref(false)
const copiedLink = ref('')

const voteLink = computed(() => `${window.location.origin}/poll/${pollId}`)
const adminLink = computed(() => `${window.location.origin}/admin/polls/${pollId}`)

const participantCount = computed(() => results.value?.participants.length ?? 0)

async function load() {
  loading.value = true
  errorMessage.value = ''
  try {
    results.value = await getOverviewPollResults(pollId)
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
    await closeOverviewPoll(pollId)
    showCloseDialog.value = false
    await load()
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : t('admin.closeFailed')
  } finally {
    closing.value = false
  }
}

async function copy(link: string, key: string) {
  try {
    await navigator.clipboard.writeText(link)
    copiedLink.value = key
    setTimeout(() => {
      if (copiedLink.value === key) {
        copiedLink.value = ''
      }
    }, 2000)
  } catch {
    errorMessage.value = t('admin.copyFailed')
  }
}

onMounted(async () => {
  try {
    const auth = await ensureLoaded()
    if (!auth.configured) {
      notConfigured.value = true
      loading.value = false
      return
    }
  } catch {
    // The auth endpoint is unreachable; load() surfaces the API error.
  }
  load()
})
</script>

<template>
  <v-row class="justify-center">
    <v-col cols="12" md="10" lg="8">
      <v-btn
        variant="text"
        color="primary"
        to="/admin"
        prepend-icon="mdi-arrow-left"
        class="mb-4 px-0"
      >
        {{ t('adminOverview.backToOverview') }}
      </v-btn>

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
        v-else-if="notConfigured"
        type="warning"
        variant="tonal"
        prominent
        icon="mdi-shield-lock-outline"
        :text="t('auth.ssoNotConfigured')"
      />

      <v-alert
        v-else-if="notFound"
        type="error"
        variant="tonal"
        prominent
        icon="mdi-calendar-remove"
        :text="t('adminOverview.notFound')"
      />

      <template v-else-if="results">
        <v-chip :color="results.poll.closed ? undefined : 'success'" size="small" class="mb-3">
          <v-icon
            :icon="results.poll.closed ? 'mdi-lock' : 'mdi-circle-small'"
            aria-hidden="true"
            size="14"
            start
          />
          {{ results.poll.closed ? t('common.closed') : t('common.openForVotes') }}
        </v-chip>
        <v-chip size="small" color="primary" class="mb-3 ml-2">
          <v-icon icon="mdi-account-group" aria-hidden="true" size="14" start />
          {{ participantCount }}
          {{ t(participantCount === 1 ? 'admin.voter' : 'admin.voters') }}
        </v-chip>

        <h1 class="text-headline-large font-weight-bold mb-2">{{ results.poll.title }}</h1>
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

        <v-card class="mb-4">
          <v-card-title class="d-flex align-center">
            <v-icon icon="mdi-link-variant" aria-hidden="true" class="mr-2" />
            {{ t('adminOverview.linksHeading') }}
          </v-card-title>
          <v-card-text>
            <v-text-field
              :model-value="voteLink"
              readonly
              density="comfortable"
              :label="t('adminOverview.voteLinkLabel')"
              class="mb-4"
            >
              <template #append>
                <v-btn
                  :color="copiedLink === 'vote' ? 'success' : 'primary'"
                  :variant="copiedLink === 'vote' ? 'flat' : 'tonal'"
                  :aria-label="
                    copiedLink === 'vote' ? t('common.copied') : t('adminOverview.copyVoteLink')
                  "
                  @click="copy(voteLink, 'vote')"
                >
                  {{ copiedLink === 'vote' ? t('common.copied') : t('common.copy') }}
                </v-btn>
              </template>
            </v-text-field>
            <v-text-field
              :model-value="adminLink"
              readonly
              density="comfortable"
              :label="t('adminOverview.adminLinkLabel')"
            >
              <template #append>
                <v-btn
                  :color="copiedLink === 'admin' ? 'success' : 'primary'"
                  :variant="copiedLink === 'admin' ? 'flat' : 'tonal'"
                  :aria-label="
                    copiedLink === 'admin' ? t('common.copied') : t('adminOverview.copyAdminLink')
                  "
                  @click="copy(adminLink, 'admin')"
                >
                  {{ copiedLink === 'admin' ? t('common.copied') : t('common.copy') }}
                </v-btn>
              </template>
            </v-text-field>
          </v-card-text>
        </v-card>

        <v-card>
          <v-card-title class="d-flex align-center">
            <v-icon icon="mdi-cog-outline" aria-hidden="true" class="mr-2" />
            {{ t('admin.manage') }}
          </v-card-title>
          <v-card-text>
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

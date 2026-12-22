<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ApiError, closeOverviewPoll, searchOverviewPolls } from '@/api'
import type { AdminPollSummary } from '@/api'
import { formatDateTime } from '@/format'

const { t } = useI18n()

const search = ref('')
const polls = ref<Array<AdminPollSummary>>([])
const loading = ref(true)
const errorMessage = ref('')
const copiedKey = ref('')
const closeTarget = ref<AdminPollSummary | null>(null)
const closing = ref(false)

// Race-safe server-side search: only the newest request may update the list.
let requestSequence = 0
let debounceTimer: ReturnType<typeof setTimeout> | undefined

const statusText = computed(() => {
  if (loading.value) {
    return t('adminOverview.loading')
  }
  const count = polls.value.length
  return t(count === 1 ? 'adminOverview.pollFound' : 'adminOverview.pollsFound', { count })
})

async function load() {
  const sequence = ++requestSequence
  loading.value = true
  errorMessage.value = ''
  try {
    const data = await searchOverviewPolls(search.value)
    if (sequence === requestSequence) {
      polls.value = data.polls
    }
  } catch (error) {
    if (sequence === requestSequence) {
      errorMessage.value = error instanceof ApiError ? error.message : t('adminOverview.loadFailed')
    }
  } finally {
    if (sequence === requestSequence) {
      loading.value = false
    }
  }
}

watch(search, () => {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(load, 300)
})

onMounted(load)

function voteLink(poll: AdminPollSummary): string {
  return `${window.location.origin}/poll/${poll.id}`
}

function adminLink(poll: AdminPollSummary): string {
  return `${window.location.origin}/admin/polls/${poll.id}`
}

async function copy(link: string, key: string) {
  try {
    await navigator.clipboard.writeText(link)
    copiedKey.value = key
    setTimeout(() => {
      if (copiedKey.value === key) {
        copiedKey.value = ''
      }
    }, 2000)
  } catch {
    errorMessage.value = t('admin.copyFailed')
  }
}

async function confirmClose() {
  if (closeTarget.value === null) {
    return
  }
  closing.value = true
  errorMessage.value = ''
  try {
    await closeOverviewPoll(closeTarget.value.id)
    closeTarget.value = null
    await load()
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : t('admin.closeFailed')
  } finally {
    closing.value = false
  }
}
</script>

<template>
  <v-row class="justify-center">
    <v-col cols="12" md="10" lg="8">
      <h1 class="text-headline-large font-weight-bold mb-2">{{ t('adminOverview.title') }}</h1>
      <p class="text-body-large text-medium-emphasis mb-6">
        {{ t('adminOverview.subtitle') }}
      </p>

      <p role="status" class="visually-hidden">{{ statusText }}</p>

      <v-text-field
        v-model="search"
        :label="t('adminOverview.searchLabel')"
        :placeholder="t('adminOverview.searchPlaceholder')"
        variant="outlined"
        density="comfortable"
        prepend-inner-icon="mdi-magnify"
        clearable
        hide-details
        class="mb-4"
      />

      <v-skeleton-loader
        v-if="loading"
        aria-busy="true"
        type="article, article, article"
        class="mx-auto"
      />

      <v-alert
        v-else-if="errorMessage"
        type="error"
        variant="tonal"
        class="mb-4"
        :text="errorMessage"
      />

      <template v-else>
        <p v-if="polls.length === 0" class="text-body-large text-medium-emphasis" role="status">
          {{ search.trim() ? t('adminOverview.noResults') : t('adminOverview.empty') }}
        </p>

        <v-card v-for="poll in polls" :key="poll.id" class="mb-4">
          <v-card-item>
            <v-card-title>
              <router-link :to="`/admin/polls/${poll.id}`" class="poll-title-link">
                {{ poll.title }}
              </router-link>
            </v-card-title>
            <v-card-subtitle v-if="poll.description" class="text-wrap">
              {{ poll.description }}
            </v-card-subtitle>
            <template #append>
              <v-chip :color="poll.closed ? 'grey' : 'success'" variant="tonal" size="small" label>
                <v-icon
                  :icon="poll.closed ? 'mdi-lock' : 'mdi-circle-small'"
                  aria-hidden="true"
                  size="14"
                  start
                />
                {{ poll.closed ? t('common.closed') : t('common.openForVotes') }}
              </v-chip>
            </template>
          </v-card-item>

          <v-card-text class="d-flex flex-wrap align-center gap-x-4 gap-y-1 pb-2">
            <span class="text-body-medium">
              <v-icon icon="mdi-account-group" aria-hidden="true" size="16" class="mr-1" />
              {{ poll.voteCount }}
              {{ t(poll.voteCount === 1 ? 'adminOverview.vote' : 'adminOverview.votes') }}
            </span>
            <span class="text-body-medium">
              <v-icon icon="mdi-calendar-multiselect" aria-hidden="true" size="16" class="mr-1" />
              {{ poll.optionCount }}
              {{ t(poll.optionCount === 1 ? 'adminOverview.date' : 'adminOverview.dates') }}
            </span>
            <span class="text-body-medium text-medium-emphasis">
              {{ t('adminOverview.created', { date: formatDateTime(poll.createdAt) }) }}
            </span>
            <code class="text-body-small text-medium-emphasis">{{ poll.id }}</code>
          </v-card-text>

          <v-card-actions class="d-flex flex-wrap gap-2 px-4 pb-4">
            <v-btn
              size="small"
              color="primary"
              variant="tonal"
              :to="`/admin/polls/${poll.id}`"
              :aria-label="`${t('common.results')}: ${poll.title}`"
            >
              <v-icon icon="mdi-chart-box-outline" aria-hidden="true" start />
              {{ t('common.results') }}
            </v-btn>
            <v-btn
              size="small"
              :color="copiedKey === `${poll.id}:vote` ? 'success' : 'primary'"
              variant="tonal"
              @click="copy(voteLink(poll), `${poll.id}:vote`)"
            >
              <v-icon
                :icon="copiedKey === `${poll.id}:vote` ? 'mdi-check' : 'mdi-link-variant'"
                aria-hidden="true"
                start
              />
              {{
                copiedKey === `${poll.id}:vote`
                  ? t('common.copied')
                  : t('adminOverview.copyVoteLink')
              }}
            </v-btn>
            <v-btn
              size="small"
              :color="copiedKey === `${poll.id}:admin` ? 'success' : 'primary'"
              variant="tonal"
              @click="copy(adminLink(poll), `${poll.id}:admin`)"
            >
              <v-icon
                :icon="copiedKey === `${poll.id}:admin` ? 'mdi-check' : 'mdi-shield-key-outline'"
                aria-hidden="true"
                start
              />
              {{
                copiedKey === `${poll.id}:admin`
                  ? t('common.copied')
                  : t('adminOverview.copyAdminLink')
              }}
            </v-btn>
            <v-btn
              size="small"
              color="error"
              variant="tonal"
              :disabled="poll.closed"
              @click="closeTarget = poll"
            >
              <v-icon icon="mdi-lock" aria-hidden="true" start />
              {{ t('admin.closePoll') }}
            </v-btn>
          </v-card-actions>
        </v-card>
      </template>

      <v-dialog
        :model-value="closeTarget !== null"
        max-width="480"
        @update:model-value="closeTarget = null"
      >
        <v-card>
          <v-card-title>{{ t('admin.closeDialogTitle') }}</v-card-title>
          <v-card-text>
            <strong class="d-block mb-2">{{ closeTarget?.title }}</strong>
            {{ t('admin.closeDialogText') }}
          </v-card-text>
          <v-card-actions>
            <v-spacer />
            <v-btn variant="text" @click="closeTarget = null">
              {{ t('common.cancel') }}
            </v-btn>
            <v-btn color="error" variant="flat" :loading="closing" @click="confirmClose">
              {{ t('admin.closePoll') }}
            </v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>
    </v-col>
  </v-row>
</template>

<style scoped>
.poll-title-link {
  color: rgb(var(--v-theme-on-surface));
  text-decoration: none;
}

.poll-title-link:hover {
  text-decoration: underline;
}
</style>

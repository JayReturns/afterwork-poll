<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ApiError, createPoll } from '@/api'
import { formatDate, parseDate, toDateString } from '@/format'

const { t } = useI18n()

const title = ref('')
const titleError = ref('')
const description = ref('')
const dates = ref<Array<string>>([])

const submitting = ref(false)
const errorMessage = ref('')
const created = ref<{ pollLink: string; adminLink: string } | null>(null)
const copied = ref('')

const canCreate = computed(() => title.value.trim().length > 0 && dates.value.length > 0)

/**
 * Bridge between the calendar (Date objects) and the poll payload
 * (YYYY-MM-DD strings). Clicking a day toggles it in the picker.
 */
const pickerDates = computed<Array<Date>>({
  get: () => dates.value.map(parseDate),
  set: (value) => {
    dates.value = [...new Set(value.map(toDateString))].sort()
  },
})

function removeDate(date: string) {
  dates.value = dates.value.filter((d) => d !== date)
}

function onTitleBlur() {
  titleError.value = title.value.trim().length < 1 ? t('home.titleRequired') : ''
}

function onTitleInput() {
  if (titleError.value && title.value.trim().length > 0) {
    titleError.value = ''
  }
}

async function submit() {
  errorMessage.value = ''
  titleError.value = title.value.trim().length < 1 ? t('home.titleRequired') : ''
  if (titleError.value) {
    return
  }
  if (dates.value.length === 0) {
    errorMessage.value = t('home.datesRequired')
    return
  }
  submitting.value = true
  try {
    const { pollId, adminToken } = await createPoll(
      title.value.trim(),
      description.value.trim(),
      dates.value,
    )
    created.value = {
      pollLink: `${window.location.origin}/poll/${pollId}`,
      adminLink: `${window.location.origin}/admin/${pollId}/${adminToken}`,
    }
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : t('home.createFailed')
  } finally {
    submitting.value = false
  }
}

async function copy(link: string, key: string) {
  try {
    await navigator.clipboard.writeText(link)
    copied.value = key
    setTimeout(() => (copied.value = ''), 2000)
  } catch {
    errorMessage.value = t('home.copyFailed')
  }
}
</script>

<template>
  <v-row class="justify-center">
    <v-col cols="12" md="9" lg="7">
      <template v-if="!created">
        <div class="text-center mb-8">
          <h1 class="text-display-medium font-weight-bold mb-2">{{ t('home.title') }}</h1>
          <p class="text-body-large text-medium-emphasis">
            {{ t('home.subtitle') }}
          </p>
        </div>

        <form novalidate @submit.prevent="submit">
          <v-card class="mb-4">
            <v-card-text>
              <v-text-field
                v-model="title"
                :label="t('home.titleLabel')"
                :placeholder="t('home.titlePlaceholder')"
                variant="outlined"
                density="comfortable"
                class="mb-4"
                :error-messages="titleError ? [titleError] : []"
                @blur="onTitleBlur"
                @input="onTitleInput"
              />
              <v-textarea
                v-model="description"
                :label="t('home.descriptionLabel')"
                :placeholder="t('home.descriptionPlaceholder')"
                variant="outlined"
                density="comfortable"
                rows="2"
                auto-grow
              />
            </v-card-text>
          </v-card>

          <v-card class="mb-4">
            <v-card-text>
              <div class="text-body-large font-weight-medium mb-2">
                <v-icon icon="mdi-calendar-plus" aria-hidden="true" class="mr-2" />
                {{ t('home.datesHeading') }}
              </div>
              <p class="text-body-medium text-medium-emphasis mt-0 mb-2">
                {{ t('home.datesHint') }}
              </p>

              <v-date-picker
                v-model="pickerDates"
                multiple
                color="primary"
                hide-header
                show-adjacent-months
                :first-day-of-week="1"
                elevation="0"
                class="mx-auto"
              />

              <div v-if="dates.length > 0" class="d-flex flex-wrap gap-2 mt-4">
                <v-chip
                  v-for="date in dates"
                  :key="date"
                  closable
                  color="primary"
                  variant="tonal"
                  size="large"
                  @click:close="removeDate(date)"
                >
                  <v-icon icon="mdi-calendar" aria-hidden="true" start />
                  {{ formatDate(date) }}
                </v-chip>
              </div>
              <p v-else class="text-body-medium text-medium-emphasis mt-4 mb-0">
                {{ t('home.noDates') }}
              </p>
            </v-card-text>
          </v-card>

          <v-alert
            v-if="errorMessage"
            type="error"
            variant="tonal"
            class="mb-4"
            :text="errorMessage"
          />

          <v-btn
            type="submit"
            color="primary"
            size="x-large"
            block
            :disabled="!canCreate"
            :loading="submitting"
          >
            <v-icon icon="mdi-cloud-upload-outline" aria-hidden="true" start />
            {{ t('home.create') }}
          </v-btn>
          <p class="text-body-medium text-medium-emphasis mt-4 text-center">
            {{ t('home.linksHint') }}
          </p>
        </form>
      </template>

      <template v-else>
        <div class="text-center mb-8">
          <v-avatar color="success" size="72" class="mb-4">
            <v-icon icon="mdi-check" aria-hidden="true" size="40" />
          </v-avatar>
          <h1 class="text-display-medium font-weight-bold mb-2">{{ t('home.createdTitle') }}</h1>
          <p class="text-body-large text-medium-emphasis">
            {{ t('home.createdHint') }}
          </p>
        </div>

        <v-alert type="warning" variant="tonal" class="mb-6">
          {{ t('home.adminLinkWarning') }}
        </v-alert>

        <v-card class="mb-4">
          <v-card-text>
            <div class="text-body-large font-weight-medium mb-2">
              <v-icon icon="mdi-link-variant" aria-hidden="true" class="mr-2" />
              {{ t('home.shareLink') }}
            </div>
            <v-text-field
              :model-value="created.pollLink"
              readonly
              variant="outlined"
              density="comfortable"
              :aria-label="t('home.pollLinkLabel')"
            >
              <template #append>
                <v-btn
                  :color="copied === 'poll' ? 'success' : 'primary'"
                  :variant="copied === 'poll' ? 'flat' : 'tonal'"
                  :aria-label="copied === 'poll' ? t('common.copied') : t('home.copyPollLink')"
                  @click="copy(created.pollLink, 'poll')"
                >
                  {{ copied === 'poll' ? t('common.copied') : t('common.copy') }}
                </v-btn>
              </template>
            </v-text-field>
            <p class="text-body-medium text-medium-emphasis mb-0">
              {{ t('home.shareHint') }}
            </p>
          </v-card-text>
        </v-card>

        <v-card class="mb-6">
          <v-card-text>
            <div class="text-body-large font-weight-medium mb-2">
              <v-icon icon="mdi-shield-key-outline" aria-hidden="true" class="mr-2" />
              {{ t('home.adminLink') }}
            </div>
            <v-text-field
              :model-value="created.adminLink"
              readonly
              variant="outlined"
              density="comfortable"
              :aria-label="t('home.adminLinkLabel')"
            >
              <template #append>
                <v-btn
                  :color="copied === 'admin' ? 'success' : 'primary'"
                  :variant="copied === 'admin' ? 'flat' : 'tonal'"
                  :aria-label="copied === 'admin' ? t('common.copied') : t('home.copyAdminLink')"
                  @click="copy(created.adminLink, 'admin')"
                >
                  {{ copied === 'admin' ? t('common.copied') : t('common.copy') }}
                </v-btn>
              </template>
            </v-text-field>
            <p class="text-body-medium text-medium-emphasis mb-0">
              {{ t('home.adminLinkHint') }}
            </p>
          </v-card-text>
        </v-card>

        <div class="text-center">
          <v-btn variant="tonal" size="large" to="/">
            <v-icon icon="mdi-plus" aria-hidden="true" start />
            {{ t('home.createAnother') }}
          </v-btn>
        </div>
      </template>
    </v-col>
  </v-row>
</template>

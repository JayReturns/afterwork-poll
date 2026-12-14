<script setup lang="ts">
import { computed, ref } from 'vue'
import { ApiError, createPoll } from '@/api'
import { formatDate } from '@/format'

const title = ref('')
const titleError = ref('')
const description = ref('')
const newDate = ref('')
const dateError = ref('')
const dates = ref<string[]>([])

const submitting = ref(false)
const errorMessage = ref('')
const created = ref<{ pollLink: string; adminLink: string } | null>(null)
const copied = ref('')

const dateRegex = /^\d{4}-\d{2}-\d{2}$/
const canCreate = computed(() => title.value.trim().length > 0 && dates.value.length > 0)

function addDate() {
  dateError.value = ''
  if (
    !dateRegex.test(newDate.value) ||
    Number.isNaN(new Date(`${newDate.value}T00:00:00`).getTime())
  ) {
    dateError.value = 'Pick a valid date first.'
    return
  }
  if (!dates.value.includes(newDate.value)) {
    dates.value.push(newDate.value)
    dates.value.sort()
  }
  newDate.value = ''
}

function removeDate(date: string) {
  dates.value = dates.value.filter((d) => d !== date)
}

function onTitleBlur() {
  titleError.value = title.value.trim().length < 1 ? 'Please give the poll a title.' : ''
}

function onTitleInput() {
  if (titleError.value && title.value.trim().length > 0) {
    titleError.value = ''
  }
}

async function submit() {
  errorMessage.value = ''
  titleError.value = title.value.trim().length < 1 ? 'Please give the poll a title.' : ''
  if (titleError.value) {
    return
  }
  if (dates.value.length === 0) {
    errorMessage.value = 'Add at least one date to vote on.'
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
  } catch (err) {
    errorMessage.value = err instanceof ApiError ? err.message : 'Could not create the poll.'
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
    errorMessage.value = 'Could not copy to clipboard. Select the link and copy it manually.'
  }
}
</script>

<template>
  <v-row class="justify-center">
    <v-col cols="12" md="9" lg="7">
      <template v-if="!created">
        <div class="text-center mb-8">
          <h1 class="text-display-medium font-weight-bold mb-2">Create a date poll</h1>
          <p class="text-body-large text-medium-emphasis">
            Pick a few dates, share one link, and let everyone vote.
          </p>
        </div>

        <form novalidate @submit.prevent="submit">
          <v-card class="mb-4">
            <v-card-text>
              <v-text-field
                v-model="title"
                label="What is this poll about?"
                placeholder="e.g. Team dinner"
                variant="outlined"
                density="comfortable"
                class="mb-4"
                :error-messages="titleError ? [titleError] : []"
                @blur="onTitleBlur"
                @input="onTitleInput"
              />
              <v-textarea
                v-model="description"
                label="Description (optional)"
                placeholder="Anything participants should know"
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
                Dates to vote on
              </div>

              <v-text-field
                v-model="newDate"
                type="date"
                label="Add a date"
                variant="outlined"
                density="comfortable"
                hide-details
                style="max-width: 320px"
                @keyup.enter.prevent="addDate"
              />
              <v-btn color="primary" variant="tonal" class="mt-3" type="button" @click="addDate">
                <v-icon icon="mdi-plus" aria-hidden="true" start />
                Add date
              </v-btn>

              <div v-if="dateError" class="text-body-medium text-error mt-2">
                {{ dateError }}
              </div>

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
                No dates yet. Add the first one above.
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
            Create poll
          </v-btn>
          <p class="text-body-medium text-medium-emphasis mt-4 text-center">
            You will get two links: one to share with participants and one private admin link.
          </p>
        </form>
      </template>

      <template v-else>
        <div class="text-center mb-8">
          <v-avatar color="success" size="72" class="mb-4">
            <v-icon icon="mdi-check" aria-hidden="true" size="40" />
          </v-avatar>
          <h1 class="text-display-medium font-weight-bold mb-2">Poll created</h1>
          <p class="text-body-large text-medium-emphasis">
            Save the admin link now — it is the only way to see results as the creator or close the
            poll.
          </p>
        </div>

        <v-alert type="warning" variant="tonal" class="mb-6">
          The admin link is shown only once. If you lose it, you cannot recover it.
        </v-alert>

        <v-card class="mb-4">
          <v-card-text>
            <div class="text-body-large font-weight-medium mb-2">
              <v-icon icon="mdi-link-variant" aria-hidden="true" class="mr-2" />
              Share link
            </div>
            <v-text-field
              :model-value="created.pollLink"
              readonly
              variant="outlined"
              density="comfortable"
              aria-label="Poll link for participants"
            >
              <template #append>
                <v-btn
                  :color="copied === 'poll' ? 'success' : 'primary'"
                  :variant="copied === 'poll' ? 'flat' : 'tonal'"
                  :aria-label="copied === 'poll' ? 'Copied' : 'Copy the poll link'"
                  @click="copy(created.pollLink, 'poll')"
                >
                  {{ copied === 'poll' ? 'Copied' : 'Copy' }}
                </v-btn>
              </template>
            </v-text-field>
            <p class="text-body-medium text-medium-emphasis mb-0">
              Send this link to the participants. They enter a name and vote yes / maybe / no for
              each date.
            </p>
          </v-card-text>
        </v-card>

        <v-card class="mb-6">
          <v-card-text>
            <div class="text-body-large font-weight-medium mb-2">
              <v-icon icon="mdi-shield-key-outline" aria-hidden="true" class="mr-2" />
              Admin link (keep private)
            </div>
            <v-text-field
              :model-value="created.adminLink"
              readonly
              variant="outlined"
              density="comfortable"
              aria-label="Private admin link"
            >
              <template #append>
                <v-btn
                  :color="copied === 'admin' ? 'success' : 'primary'"
                  :variant="copied === 'admin' ? 'flat' : 'tonal'"
                  :aria-label="copied === 'admin' ? 'Copied' : 'Copy the admin link'"
                  @click="copy(created.adminLink, 'admin')"
                >
                  {{ copied === 'admin' ? 'Copied' : 'Copy' }}
                </v-btn>
              </template>
            </v-text-field>
            <p class="text-body-medium text-medium-emphasis mb-0">
              This link always shows the results and lets you close the poll.
            </p>
          </v-card-text>
        </v-card>

        <div class="text-center">
          <v-btn variant="tonal" size="large" to="/">
            <v-icon icon="mdi-plus" aria-hidden="true" start />
            Create another poll
          </v-btn>
        </div>
      </template>
    </v-col>
  </v-row>
</template>

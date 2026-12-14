<script setup lang="ts">
import { ref } from 'vue'
import { ApiError, createPoll } from '@/api'
import { formatDate } from '@/format'

const title = ref('')
const description = ref('')
const newDate = ref('')
const dates = ref<string[]>([])

const submitting = ref(false)
const errorMessage = ref('')
const created = ref<{ pollLink: string; adminLink: string } | null>(null)
const copied = ref('')

const dateRegex = /^\d{4}-\d{2}-\d{2}$/

function addDate() {
  if (
    !dateRegex.test(newDate.value) ||
    Number.isNaN(new Date(`${newDate.value}T00:00:00`).getTime())
  ) {
    errorMessage.value = 'Pick a valid date first.'
    return
  }
  if (!dates.value.includes(newDate.value)) {
    dates.value.push(newDate.value)
    dates.value.sort()
  }
  newDate.value = ''
  errorMessage.value = ''
}

function removeDate(date: string) {
  dates.value = dates.value.filter((d) => d !== date)
}

async function submit() {
  errorMessage.value = ''
  if (title.value.trim().length < 1) {
    errorMessage.value = 'Please enter a title.'
    return
  }
  if (dates.value.length === 0) {
    errorMessage.value = 'Add at least one date.'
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
  <v-row justify="center">
    <v-col cols="12" md="8" lg="6">
      <template v-if="!created">
        <h1 class="text-h4 mb-4">Create a date poll</h1>

        <v-card>
          <v-card-text>
            <v-text-field
              v-model="title"
              label="Title"
              placeholder="e.g. Team dinner"
              variant="outlined"
              density="comfortable"
            />
            <v-textarea
              v-model="description"
              label="Description (optional)"
              placeholder="Anything participants should know"
              variant="outlined"
              density="comfortable"
              rows="2"
              class="mb-4"
            />

            <v-text-field
              v-model="newDate"
              :type="'date'"
              label="Add a date"
              variant="outlined"
              density="comfortable"
              :hide-details="true"
              @keyup.enter="addDate"
            >
              <template #append>
                <v-btn color="primary" variant="flat" @click="addDate"> Add </v-btn>
              </template>
            </v-text-field>

            <div v-if="dates.length > 0" class="d-flex flex-wrap gap-2 mt-4">
              <v-chip
                v-for="date in dates"
                :key="date"
                closable
                :color="'primary'"
                :variant="'tonal'"
                @click:remove="removeDate(date)"
              >
                {{ formatDate(date) }}
              </v-chip>
            </div>

            <v-alert v-if="errorMessage" type="error" class="mt-4" :text="errorMessage" />
          </v-card-text>
          <v-card-actions>
            <v-btn
              color="primary"
              variant="flat"
              size="large"
              :loading="submitting"
              @click="submit"
            >
              Create poll
            </v-btn>
          </v-card-actions>
        </v-card>
      </template>

      <template v-else>
        <h1 class="text-h4 mb-4">Poll created</h1>

        <v-alert
          type="warning"
          variant="tonal"
          class="mb-4"
          text="Save the admin link now. It is the only way to view results as the creator or close the poll."
        />

        <v-card class="mb-4">
          <v-card-title>Share link</v-card-title>
          <v-card-text>
            <v-text-field
              :model-value="created.pollLink"
              readonly
              variant="outlined"
              density="comfortable"
            >
              <template #append>
                <v-btn
                  :color="copied === 'poll' ? 'success' : 'primary'"
                  variant="tonal"
                  @click="copy(created.pollLink, 'poll')"
                >
                  {{ copied === 'poll' ? 'Copied' : 'Copy' }}
                </v-btn>
              </template>
            </v-text-field>
            <p class="text-body-2">Send this link to the participants.</p>
          </v-card-text>
        </v-card>

        <v-card>
          <v-card-title>Admin link</v-card-title>
          <v-card-text>
            <v-text-field
              :model-value="created.adminLink"
              readonly
              variant="outlined"
              density="comfortable"
            >
              <template #append>
                <v-btn
                  :color="copied === 'admin' ? 'success' : 'primary'"
                  variant="tonal"
                  @click="copy(created.adminLink, 'admin')"
                >
                  {{ copied === 'admin' ? 'Copied' : 'Copy' }}
                </v-btn>
              </template>
            </v-text-field>
            <p class="text-body-2">
              Keep this link private. It shows the results and lets you close the poll.
            </p>
          </v-card-text>
        </v-card>
      </template>
    </v-col>
  </v-row>
</template>

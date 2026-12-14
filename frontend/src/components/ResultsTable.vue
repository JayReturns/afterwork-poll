<script setup lang="ts">
import type { Answer, Results } from '@/api'
import { formatDate } from '@/format'

const props = defineProps<{ results: Results }>()

const ANSWER_META: Record<Answer, { icon: string; color: string; label: string }> = {
  yes: { icon: 'mdi-check-circle', color: 'success', label: 'Yes' },
  maybe: { icon: 'mdi-help-circle', color: 'warning', label: 'Maybe' },
  no: { icon: 'mdi-close-circle', color: 'error', label: 'No' },
}

function meta(answer: Answer | undefined) {
  return ANSWER_META[answer ?? 'no']
}
</script>

<template>
  <v-table>
    <thead>
      <tr>
        <th class="text-left">Participant</th>
        <th v-for="option in props.results.poll.dates" :key="option.id" class="text-center">
          {{ formatDate(option.date) }}
        </th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="participant in props.results.participants" :key="participant.name">
        <td>{{ participant.name }}</td>
        <td v-for="option in props.results.poll.dates" :key="option.id" class="text-center">
          <v-icon
            :color="meta(participant.answers[option.id]).color"
            :icon="meta(participant.answers[option.id]).icon"
          />
        </td>
      </tr>
      <tr v-if="props.results.participants.length > 0" class="font-weight-bold">
        <td>Yes / Maybe / No</td>
        <td v-for="option in props.results.poll.dates" :key="option.id" class="text-center">
          {{ props.results.counts[option.id]?.yes ?? 0 }} /
          {{ props.results.counts[option.id]?.maybe ?? 0 }} /
          {{ props.results.counts[option.id]?.no ?? 0 }}
        </td>
      </tr>
    </tbody>
    <tfoot v-if="props.results.participants.length === 0">
      <tr>
        <td :colspan="props.results.poll.dates.length + 1">No votes yet.</td>
      </tr>
    </tfoot>
  </v-table>
</template>

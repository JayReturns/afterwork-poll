<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Answer, Results } from '@/api'
import { formatDate } from '@/format'

const { t } = useI18n()

const props = defineProps<{ results: Results }>()

const ANSWER_META: Record<Answer, { icon: string; labelKey: string }> = {
  yes: { icon: 'mdi-check-circle', labelKey: 'vote.yes' },
  maybe: { icon: 'mdi-help-circle', labelKey: 'vote.maybe' },
  no: { icon: 'mdi-close-circle', labelKey: 'vote.no' },
}

const dates = computed(() => props.results.poll.dates)

/** Highest yes count wins; several columns can tie. */
const bestOptionIds = computed(() => {
  const entries = dates.value.map((option) => ({
    id: option.id,
    yes: props.results.counts[option.id]?.yes ?? 0,
  }))
  const max = Math.max(...entries.map((entry) => entry.yes))
  return max > 0
    ? new Set(entries.filter((entry) => entry.yes === max).map((e) => e.id))
    : new Set<string>()
})

/** Column labels for the stacked mobile layout, injected via CSS variables. */
const labelVars = computed(() => {
  const vars: Record<string, string> = {}
  dates.value.forEach((option, index) => {
    vars[`--label-${index + 1}`] = formatDate(option.date)
  })
  return vars
})

function meta(answer: Answer | undefined) {
  return ANSWER_META[answer ?? 'no']
}

function countsOf(optionId: string) {
  return props.results.counts[optionId] ?? { yes: 0, maybe: 0, no: 0 }
}
</script>

<template>
  <div class="results-scroll" tabindex="0" role="region" :aria-label="t('results.ariaLabel')">
    <table class="results-table" :style="labelVars">
      <caption class="visually-hidden">
        {{
          t('results.caption')
        }}
      </caption>
      <thead>
        <tr>
          <th scope="col" class="text-left">{{ t('results.participant') }}</th>
          <th
            v-for="option in dates"
            :key="option.id"
            scope="col"
            class="text-center"
            :class="{ 'results-best': bestOptionIds.has(option.id) }"
          >
            {{ formatDate(option.date) }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="participant in results.participants" :key="participant.name">
          <th scope="row">
            {{ participant.name }}
          </th>
          <td
            v-for="option in dates"
            :key="option.id"
            class="text-center"
            :class="{ 'results-best': bestOptionIds.has(option.id) }"
          >
            <v-icon
              :class="{
                'text-success': participant.answers[option.id] === 'yes',
                'text-warning': participant.answers[option.id] === 'maybe',
                'text-error': participant.answers[option.id] === 'no',
              }"
              :icon="meta(participant.answers[option.id]).icon"
              aria-hidden="true"
            />
            <span class="visually-hidden">{{
              t(meta(participant.answers[option.id]).labelKey)
            }}</span>
          </td>
        </tr>
      </tbody>
      <tfoot v-if="results.participants.length > 0">
        <tr>
          <th scope="row">{{ t('results.totals') }}</th>
          <td
            v-for="option in dates"
            :key="option.id"
            class="text-center font-weight-bold"
            :class="{ 'results-best': bestOptionIds.has(option.id) }"
          >
            {{ countsOf(option.id).yes }} / {{ countsOf(option.id).maybe }} /
            {{ countsOf(option.id).no }}
          </td>
        </tr>
      </tfoot>
    </table>
    <p v-if="results.participants.length === 0" class="text-body-medium text-medium-emphasis mt-2">
      {{ t('results.noVotes') }}
    </p>
    <p v-else-if="bestOptionIds.size > 0" class="text-body-medium text-medium-emphasis mt-2">
      <v-icon icon="mdi-star" size="16" aria-hidden="true" />
      {{ t(bestOptionIds.size > 1 ? 'results.bestTie' : 'results.bestSingle') }}
    </p>
  </div>
</template>

<style scoped>
.results-scroll {
  container-type: inline-size;
  overflow: auto;
  max-inline-size: 100%;
}

.results-table {
  inline-size: 100%;
  border-collapse: collapse;
  font-size: 0.95rem;
}

.results-table th,
.results-table td {
  padding: 0.6rem 0.9rem;
  border-block-end: 1px solid rgb(var(--v-theme-outline-variant));
}

.results-table thead th {
  font-weight: 600;
  color: rgb(var(--v-theme-on-surface-variant));
}

/* Sticky participant column while scrolling horizontally. */
.results-table tbody th,
.results-table tfoot th {
  position: sticky;
  inset-inline-start: 0;
  z-index: 1;
  background: rgb(var(--v-theme-surface));
  text-align: start;
  font-weight: 500;
}

.results-table tfoot th,
.results-table tfoot td {
  border-block-end: 0;
}

.results-best {
  background: rgba(var(--v-theme-primary), 0.08);
}

/* Narrow containers (phones, side panels): stack as cards instead of
   shrinking columns below legibility. Labels are injected per cell via
   CSS variables; the header row is removed from the accessibility tree. */
@container (width < 560px) {
  .results-table,
  .results-table tbody,
  .results-table tr,
  .results-table th,
  .results-table td {
    display: block;
  }

  .results-table thead {
    display: none;
  }

  .results-table tr {
    margin-block-end: 1rem;
    border: 1px solid rgb(var(--v-theme-outline-variant));
    border-radius: 8px;
    padding: 0.25rem;
  }

  .results-table tbody th,
  .results-table tfoot th {
    position: static;
    background: transparent;
    font-weight: 600;
  }

  .results-table td {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-block-end: 0;
  }

  .results-table td::before {
    content: var(--label-1) ': ';
    color: rgb(var(--v-theme-on-surface-variant));
  }

  .results-table td:nth-of-type(2)::before {
    content: var(--label-2) ': ';
  }

  .results-table td:nth-of-type(3)::before {
    content: var(--label-3) ': ';
  }

  .results-table td:nth-of-type(4)::before {
    content: var(--label-4) ': ';
  }

  .results-table td:nth-of-type(5)::before {
    content: var(--label-5) ': ';
  }

  .results-table td:nth-of-type(6)::before {
    content: var(--label-6) ': ';
  }
}
</style>

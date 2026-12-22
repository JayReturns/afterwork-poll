<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { Answer, PollOption } from '@/api'
import { formatDate } from '@/format'

const { t } = useI18n()

const props = defineProps<{
  options: Array<PollOption>
  answers: Record<string, Answer | undefined>
  showErrors: boolean
}>()

const emit = defineEmits<{
  'update:answer': [optionId: string, value: Answer]
}>()

const CHOICES: Array<{ value: Answer; labelKey: string; icon: string }> = [
  { value: 'yes', labelKey: 'vote.yes', icon: 'mdi-check' },
  { value: 'maybe', labelKey: 'vote.maybe', icon: 'mdi-help' },
  { value: 'no', labelKey: 'vote.no', icon: 'mdi-close' },
]

function select(optionId: string, value: Answer) {
  emit('update:answer', optionId, value)
}

function isUnanswered(optionId: string): boolean {
  return props.showErrors && props.answers[optionId] === undefined
}
</script>

<template>
  <div class="vote-matrix-scroll" tabindex="0" role="region" :aria-label="t('vote.caption')">
    <table class="vote-matrix">
      <caption class="visually-hidden">
        {{
          t('vote.caption')
        }}
      </caption>
      <thead>
        <tr>
          <th scope="col" class="vote-date-col">
            <span class="visually-hidden">{{ t('vote.date') }}</span>
          </th>
          <th v-for="choice in CHOICES" :key="choice.value" scope="col">
            <span class="vote-head">
              <v-icon :icon="choice.icon" aria-hidden="true" size="18" />
              {{ t(choice.labelKey) }}
            </span>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="option in props.options"
          :key="option.id"
          :class="{ 'vote-row-error': isUnanswered(option.id) }"
        >
          <th scope="row" class="vote-date-col">{{ formatDate(option.date) }}</th>
          <td v-for="choice in CHOICES" :key="choice.value" class="vote-cell">
            <label class="vote-option" :class="`vote-option-${choice.value}`">
              <input
                class="vote-input"
                type="radio"
                :name="`answer-${option.id}`"
                :value="choice.value"
                :checked="props.answers[option.id] === choice.value"
                @change="select(option.id, choice.value)"
              />
              <v-icon :icon="choice.icon" aria-hidden="true" size="20" />
              <span class="visually-hidden">
                {{
                  t('vote.choiceFor', {
                    choice: t(choice.labelKey),
                    date: formatDate(option.date),
                  })
                }}
              </span>
            </label>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.vote-matrix-scroll {
  overflow-x: auto;
  max-inline-size: 100%;
}

.vote-matrix {
  inline-size: 100%;
  border-collapse: collapse;
}

.vote-matrix th,
.vote-matrix td {
  padding: 0.5rem 0.75rem;
  border-block-end: 1px solid rgb(var(--v-theme-outline-variant));
}

.vote-matrix thead th {
  font-weight: 600;
  color: rgb(var(--v-theme-on-surface-variant));
  text-align: center;
  white-space: nowrap;
}

.vote-head {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.vote-date-col {
  text-align: start;
  font-weight: 500;
  white-space: nowrap;
}

.vote-cell {
  text-align: center;
}

/* The global .visually-hidden class reveals itself on focus/active
   (skip-link pattern). A radio must stay hidden at all times — the
   label's focus ring is the visible focus indicator. Kept in the
   accessibility tree, not display: none. */
.vote-input {
  position: absolute;
  clip-path: inset(50%);
  overflow: hidden;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  border: 0;
  white-space: nowrap;
}

.vote-option {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-inline-size: 44px;
  min-block-size: 44px;
  border: 1px solid rgb(var(--v-theme-outline));
  border-radius: 8px;
  color: rgb(var(--v-theme-on-surface-variant));
  cursor: pointer;
  transition:
    background-color 0.15s cubic-bezier(0.2, 0, 0, 1),
    color 0.15s cubic-bezier(0.2, 0, 0, 1),
    border-color 0.15s cubic-bezier(0.2, 0, 0, 1);
}

/* MD3 hover state layer, using Vuetify's own opacity token. */
.vote-option:hover {
  background: rgba(var(--v-theme-on-surface), var(--v-hover-opacity));
}

.vote-option:focus-within {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}

/* Checked segments use the MD3 container/on-container role pairs. */
.vote-option-yes:has(input:checked) {
  background: rgb(var(--v-theme-success-container));
  border-color: rgb(var(--v-theme-success-container));
  color: rgb(var(--v-theme-on-success-container));
}

.vote-option-maybe:has(input:checked) {
  background: rgb(var(--v-theme-warning-container));
  border-color: rgb(var(--v-theme-warning-container));
  color: rgb(var(--v-theme-on-warning-container));
}

.vote-option-no:has(input:checked) {
  background: rgb(var(--v-theme-error-container));
  border-color: rgb(var(--v-theme-error-container));
  color: rgb(var(--v-theme-on-error-container));
}

/* Unanswered rows after a submit attempt: bar + color, not color alone. */
.vote-row-error .vote-date-col {
  box-shadow: inset 3px 0 0 rgb(var(--v-theme-error));
  color: rgb(var(--v-theme-error));
}
</style>

<script setup lang="ts">
import type { Answer } from '@/api'
import { formatDate } from '@/format'

const props = defineProps<{
  optionId: string
  date: string
  modelValue: Answer | undefined
  error: boolean
}>()

const emit = defineEmits<{ 'update:modelValue': [value: Answer] }>()

const CHOICES: { value: Answer; label: string; icon: string }[] = [
  { value: 'yes', label: 'Yes', icon: 'mdi-check' },
  { value: 'maybe', label: 'Maybe', icon: 'mdi-help' },
  { value: 'no', label: 'No', icon: 'mdi-close' },
]

function select(value: Answer) {
  emit('update:modelValue', value)
}

const parsed = new Date(`${props.date}T00:00:00`)
const year = parsed.toLocaleDateString(undefined, { year: 'numeric' })
const dayNumber = parsed.toLocaleDateString(undefined, { day: 'numeric' })
const month = parsed.toLocaleDateString(undefined, { month: 'short' })
</script>

<template>
  <fieldset class="vote-row" :class="{ 'vote-row-error': props.error }">
    <legend class="visually-hidden">Answer for {{ formatDate(props.date) }}</legend>

    <div class="vote-date">
      <span class="vote-day">{{ dayNumber }}</span>
      <span class="vote-month">{{ month }}</span>
      <span class="vote-year">{{ year }}</span>
    </div>

    <div class="vote-controls">
      <label
        v-for="choice in CHOICES"
        :key="choice.value"
        class="vote-choice"
        :class="`vote-choice-${choice.value}`"
      >
        <input
          class="visually-hidden"
          type="radio"
          :name="`answer-${props.optionId}`"
          :value="choice.value"
          :checked="props.modelValue === choice.value"
          @change="select(choice.value)"
        />
        <v-icon :icon="choice.icon" aria-hidden="true" size="20" />
        {{ choice.label }}
      </label>
    </div>
  </fieldset>
</template>

<style scoped>
.vote-row {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
  border: 2px solid transparent;
  border-radius: 12px;
  padding: 0.75rem;
  margin: 0;
}

.vote-row-error {
  border-color: rgb(var(--v-theme-error));
}

.vote-date {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
  min-inline-size: 3.5rem;
  text-align: center;
}

.vote-day {
  font-size: 1.5rem;
  font-weight: 700;
  color: rgb(var(--v-theme-primary));
}

.vote-month {
  font-size: 0.8rem;
  font-weight: 600;
  color: rgba(var(--v-theme-on-surface), 0.7);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.vote-year {
  font-size: 0.7rem;
  color: rgba(var(--v-theme-on-surface), 0.55);
}

.vote-controls {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  flex: 1;
}

.vote-choice {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.55rem 1.1rem;
  min-block-size: 44px;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.2);
  border-radius: 999px;
  background: transparent;
  color: rgba(var(--v-theme-on-surface), 0.75);
  font-size: 0.9rem;
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    color 0.15s ease,
    border-color 0.15s ease;
}

.vote-choice:hover {
  border-color: rgba(var(--v-theme-on-surface), 0.45);
}

.vote-choice:focus-within {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}

.vote-choice-yes:has(input:checked) {
  background: rgb(var(--v-theme-success));
  border-color: rgb(var(--v-theme-success));
  color: white;
}

.vote-choice-maybe:has(input:checked) {
  background: rgb(var(--v-theme-warning));
  border-color: rgb(var(--v-theme-warning));
  color: rgba(0, 0, 0, 0.85);
}

.vote-choice-no:has(input:checked) {
  background: rgb(var(--v-theme-error));
  border-color: rgb(var(--v-theme-error));
  color: white;
}
</style>

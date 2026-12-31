<script setup lang="ts">
import { computed } from 'vue'
import ScreenHeader from '@/components/ScreenHeader.vue'
import SegmentedControl from '@/components/SegmentedControl.vue'
import {
  closePlannedMeal,
  editorDate,
  editorMode,
  editorSlot,
  isPlanning,
  openMode,
  selectSlot,
  type EditorMode,
} from '@/composables/useMealEditor'
import { loggedMeal } from '@/composables/useNutrition'
import { today } from '@/composables/useToday'
import { formatDate, formatLongDate } from '@/domain/dates'
import { SLOTS } from '@/domain/nutrition'
import MealForm from './MealForm.vue'
import PlanForm from './PlanForm.vue'
import SlipForm from './SlipForm.vue'

const MODES = [
  { value: 'meal', label: 'Repas' },
  { value: 'plan', label: 'Planifier' },
  { value: 'slip', label: 'Écart' },
] as const

const mode = computed<EditorMode>({ get: () => editorMode.value, set: openMode })
const isMealForm = computed(() => mode.value === 'meal' || isPlanning.value)
const isOtherDay = computed(() => isMealForm.value && editorDate.value !== today.value)

const title = computed(() => {
  if (isPlanning.value) {
    if (editorDate.value === today.value) return 'Pour aujourd’hui'
    return `Pour ${formatDate(editorDate.value, { weekday: 'long' })}`
  }
  return mode.value === 'plan' ? 'Planifier' : 'Noter'
})
</script>

<template>
  <div class="screen">
    <ScreenHeader
      :title="title"
      tone="nutrition"
      :has-back="isPlanning"
      @back="closePlannedMeal"
    >
      <p v-if="isOtherDay && !isPlanning" class="note">
        Repas du <strong>{{ formatLongDate(editorDate) }}</strong>
      </p>
      <SegmentedControl
        v-model="mode"
        :options="MODES"
        label="Que veux-tu noter ?"
        data-tour="entry-modes"
      />
      <div v-if="isMealForm" class="columns four" role="group" aria-label="Moment du repas">
        <button
          v-for="(slot, index) in SLOTS"
          :key="slot.label"
          type="button"
          class="slot"
          :aria-pressed="index === editorSlot"
          :aria-label="
            slot.label + (!isPlanning && loggedMeal(editorDate, index) ? ', déjà noté' : '')
          "
          @click="selectSlot(index)"
        >
          {{ slot.short }}
        </button>
      </div>
    </ScreenHeader>
    <MealForm v-if="isMealForm" />
    <PlanForm v-else-if="mode === 'plan'" />
    <SlipForm v-else />
  </div>
</template>

<style scoped>
.slot {
  min-height: 44px;
  border-radius: var(--rayon-bouton);
  background: var(--fond-doux);
  font-size: 14px;
  font-weight: 600;
}
.slot[aria-pressed='true'] {
  background: var(--action);
  color: var(--action-texte);
}
</style>

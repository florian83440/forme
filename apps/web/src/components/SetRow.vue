<script setup lang="ts">
import type { Exercise, ExerciseSet } from '@forme/shared'
import { computed } from 'vue'
import { MAX_LOAD_KG, MAX_REPS, unitOf } from '@/domain/exercises'
import SetField from './SetField.vue'

/** Une série : ses répétitions, sa charge, puis l'action donnée par l'écran. */
const props = defineProps<{ exercise: Exercise; position: number }>()
defineEmits<{ change: [changes: Partial<ExerciseSet>] }>()

const set = computed(() => props.exercise.sets[props.position]!)
const unit = computed(() => unitOf(props.exercise))
const label = computed(() => `${props.exercise.name}, série ${props.position + 1}`)
</script>

<template>
  <li>
    <span class="name">Série {{ position + 1 }}</span>
    <SetField
      :value="set.reps"
      :unit="unit"
      :label="`${unit}, ${label}`"
      :min="1"
      :max="MAX_REPS"
      :decimals="0"
      @save="$emit('change', { reps: $event })"
    />
    <SetField
      v-if="unit === 'reps'"
      :value="set.loadKg"
      unit="kg"
      :label="`kg, ${label}`"
      :min="0"
      :max="MAX_LOAD_KG"
      :decimals="2"
      @save="$emit('change', { loadKg: $event })"
    />
    <slot />
  </li>
</template>

<style scoped>
li {
  min-height: 52px;
  display: flex;
  align-items: center;
  gap: 8px;
}
.name {
  flex: none;
  width: 54px;
  font-size: 14px;
  color: var(--texte-doux);
}
</style>

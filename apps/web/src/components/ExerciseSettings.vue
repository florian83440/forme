<script setup lang="ts">
import type { Exercise } from '@forme/shared'
import { computed } from 'vue'
import { makeSets, MAX_SETS, stepLoad, stepReps, unitOf } from '@/domain/exercises'
import { formatKg, plural } from '@/domain/format'
import ExerciseThumbnail from './ExerciseThumbnail.vue'
import NumberStepper from './NumberStepper.vue'

const props = defineProps<{
  exercise: Exercise
  /** true : les séries sont déjà faites. false : elles restent à faire. */
  hasDoneSets: boolean
}>()
const emit = defineEmits<{ change: [changes: Partial<Exercise>]; remove: [] }>()

const unit = computed(() => unitOf(props.exercise))
const setCount = computed(
  () => props.exercise.sets.filter((isDone) => isDone === props.hasDoneSets).length,
)
function changeSets(step: number) {
  const count = Math.min(MAX_SETS, Math.max(1, setCount.value + step))
  emit('change', { sets: makeSets(count, props.hasDoneSets) })
}
</script>

<template>
  <li>
    <div class="title">
      <ExerciseThumbnail :name="exercise.name" />
      <strong>{{ exercise.name }}</strong>
    </div>
    <div class="settings">
      <NumberStepper
        :value="plural(setCount, 'série')"
        :label="`séries, ${exercise.name}`"
        @less="changeSets(-1)"
        @more="changeSets(1)"
      />
      <NumberStepper
        :value="`${exercise.reps} ${unit}`"
        :label="`par série, ${exercise.name}`"
        @less="$emit('change', { reps: stepReps(exercise, -1) })"
        @more="$emit('change', { reps: stepReps(exercise, 1) })"
      />
      <NumberStepper
        v-if="unit === 'reps'"
        :value="formatKg(exercise.loadKg, 2)"
        :label="`charge, ${exercise.name}`"
        @less="$emit('change', { loadKg: stepLoad(exercise, -1) })"
        @more="$emit('change', { loadKg: stepLoad(exercise, 1) })"
      />
      <button
        type="button"
        class="link-button"
        :aria-label="`Retirer, ${exercise.name}`"
        @click="$emit('remove')"
      >
        Retirer
      </button>
    </div>
  </li>
</template>

<style scoped>
li {
  padding: 12px 0;
  border-bottom: 1px solid var(--ligne);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.title {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 12px;
}
.title strong {
  min-width: 0;
  overflow-wrap: anywhere;
  font-size: 18px;
  line-height: 1.15;
}
.settings {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 8px 4px;
}
.settings > * {
  justify-self: start;
}
.link-button {
  padding: 0 12px;
}
</style>

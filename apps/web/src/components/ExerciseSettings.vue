<script setup lang="ts">
import type { Exercise } from '@forme/shared'
import { computed } from 'vue'
import { addSet, changeSet, loadRange, MAX_SETS, stepSets, unitOf } from '@/domain/exercises'
import ExerciseThumbnail from './ExerciseThumbnail.vue'
import NumberStepper from './NumberStepper.vue'
import SetRow from './SetRow.vue'

const props = defineProps<{ exercise: Exercise }>()
defineEmits<{ change: [exercise: Exercise]; remove: [] }>()

const hasLoad = computed(() => unitOf(props.exercise) === 'reps')
const withoutSet = (position: number): Exercise => ({
  ...props.exercise,
  sets: props.exercise.sets.filter((_, index) => index !== position),
})
</script>

<template>
  <li class="exercise">
    <div class="between">
      <div class="title">
        <ExerciseThumbnail :name="exercise.name" />
        <strong>{{ exercise.name }}</strong>
      </div>
      <NumberStepper
        v-if="hasLoad"
        :value="loadRange(exercise.sets)"
        :label="`charge de toutes les séries, ${exercise.name}`"
        @less="$emit('change', stepSets(exercise, 'loadKg', -1))"
        @more="$emit('change', stepSets(exercise, 'loadKg', 1))"
      />
    </div>
    <ul>
      <SetRow
        v-for="(_, position) in exercise.sets"
        :key="position"
        :exercise="exercise"
        :position="position"
        @change="$emit('change', changeSet(exercise, position, $event))"
      >
        <button
          type="button"
          class="remove"
          :disabled="exercise.sets.length === 1"
          :aria-label="`Retirer la série ${position + 1}, ${exercise.name}`"
          @click="$emit('change', withoutSet(position))"
        >
          ×
        </button>
      </SetRow>
    </ul>
    <div class="between">
      <button
        type="button"
        class="button compact"
        :disabled="exercise.sets.length >= MAX_SETS"
        :aria-label="`Ajouter une série, ${exercise.name}`"
        @click="$emit('change', addSet(exercise))"
      >
        Ajouter une série
      </button>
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
.exercise {
  padding: 12px 0;
  border-bottom: 1px solid var(--ligne);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.title {
  flex: 1 1 0;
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
.remove {
  flex: none;
  width: 44px;
  height: 44px;
  font-size: 22px;
}
.remove:disabled {
  visibility: hidden;
}
</style>

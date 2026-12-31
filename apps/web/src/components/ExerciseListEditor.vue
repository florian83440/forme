<script setup lang="ts">
import type { Exercise } from '@forme/shared'
import { useRouter } from 'vue-router'
import { useExerciseTarget } from '@/composables/useExerciseTarget'
import { isWide } from '@/composables/useLayout'
import ExerciseSettings from './ExerciseSettings.vue'

const props = defineProps<{ exercises: Exercise[]; hasDoneSets: boolean }>()
const emit = defineEmits<{ change: [exercises: Exercise[]] }>()

const router = useRouter()
const target = useExerciseTarget()

const change = (index: number, changes: Partial<Exercise>) =>
  emit(
    'change',
    props.exercises.map((exercise, position) =>
      position === index ? { ...exercise, ...changes } : exercise,
    ),
  )
const remove = (index: number) =>
  emit(
    'change',
    props.exercises.filter((_, position) => position !== index),
  )
</script>

<template>
  <section class="stack">
    <h2 class="section-title">Exercices</h2>
    <p v-if="!exercises.length" class="info">
      {{
        isWide
          ? 'Aucun exercice. Choisis-en un dans la liste à droite.'
          : 'Aucun exercice pour l’instant.'
      }}
    </p>
    <ul v-else>
      <ExerciseSettings
        v-for="(exercise, index) in exercises"
        :key="`${index}-${exercise.name}`"
        :exercise="exercise"
        :has-done-sets="hasDoneSets"
        @change="change(index, $event)"
        @remove="remove(index)"
      />
    </ul>
    <button
      v-if="!isWide"
      type="button"
      class="button"
      @click="router.push(`${target.path}/exercices`)"
    >
      Ajouter un exercice
    </button>
    <p v-if="exercises.length" class="small">Dessins : Everkinetic, Workout Guide, CC BY-SA</p>
  </section>
</template>

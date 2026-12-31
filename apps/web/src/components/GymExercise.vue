<script setup lang="ts">
import type { Exercise, ZoneId } from '@forme/shared'
import { computed } from 'vue'
import { previousExercise, removeExercise, toggleSet, updateExercise } from '@/composables/useTraining'
import { drawingUrl } from '@/domain/drawings'
import { findInLibrary, unitOf, zonesOf } from '@/domain/exercises'
import { formatKg, joinNames, upperFirst } from '@/domain/format'
import { ZONE_NAMES } from '@/domain/zones'
import ExerciseThumbnail from './ExerciseThumbnail.vue'
import NumberStepper from './NumberStepper.vue'

const props = defineProps<{
  exercise: Exercise
  index: number
  /** Position de la série en cours dans cet exercice, ou -1. */
  currentSet: number
}>()
const isOpen = defineModel<boolean>('open', { required: true })

const LOAD_STEP_KG = 2.5
const MAX_SETS = 50
const REPS_STEPS = { reps: 1, min: 1, s: 5 } as const

const known = computed(() => findInLibrary(props.exercise.name))
const unit = computed(() => unitOf(props.exercise))
const repsLabel = computed(() => `${props.exercise.reps} ${unit.value}`)
const previous = computed(() => {
  const last = previousExercise(props.exercise.name)
  if (last && unit.value === 'reps') return `Avant : ${formatKg(last.loadKg, 2)}`
  return unit.value === 'min' ? `Rounds de ${props.exercise.reps} min` : repsLabel.value
})
const muscles = computed(() =>
  upperFirst(
    joinNames((Object.keys(zonesOf(props.exercise)) as ZoneId[]).map((zone) => ZONE_NAMES[zone])),
  ),
)
const hasFreeDrawing = computed(() => known.value && known.value.endDrawing !== 'sac.svg')

const changeLoad = (step: number) =>
  updateExercise(props.index, { loadKg: Math.max(0, props.exercise.loadKg + step) })
function changeReps(direction: 1 | -1) {
  const step = REPS_STEPS[unit.value]
  return updateExercise(props.index, {
    reps: Math.max(step, props.exercise.reps + direction * step),
  })
}
const setState = (isDone: boolean, position: number) => {
  if (isDone) return 'Faite'
  return position === props.currentSet ? 'En cours' : ''
}
const setHint = (isDone: boolean, position: number) =>
  `${props.exercise.name}, série ${position + 1}, ${(setState(isDone, position) || 'À venir').toLowerCase()}`
</script>

<template>
  <section>
    <div class="head">
      <button
        type="button"
        class="title"
        :aria-expanded="isOpen"
        :aria-label="`Détails, ${exercise.name}`"
        @click="isOpen = !isOpen"
      >
        <ExerciseThumbnail :name="exercise.name" />
        <span class="texts">
          <strong>{{ exercise.name }}</strong>
          <span class="muted">{{ previous }}</span>
        </span>
      </button>
      <NumberStepper
        v-if="unit === 'reps'"
        :value="formatKg(exercise.loadKg, 2)"
        :label="`charge, ${exercise.name}`"
        @less="changeLoad(-LOAD_STEP_KG)"
        @more="changeLoad(LOAD_STEP_KG)"
      />
    </div>
    <div class="sets">
      <button
        v-for="(isDone, position) in exercise.sets"
        :key="position"
        type="button"
        class="set"
        :class="{ current: position === currentSet }"
        :aria-pressed="isDone"
        :aria-label="setHint(isDone, position)"
        @click="toggleSet(index, position)"
      >
        {{ repsLabel }}
        <span v-if="setState(isDone, position)">{{ setState(isDone, position) }}</span>
      </button>
      <button
        v-if="exercise.sets.length < MAX_SETS"
        type="button"
        class="set add"
        :aria-label="`Ajouter une série, ${exercise.name}`"
        @click="updateExercise(index, { sets: [...exercise.sets, false] })"
      >
        +
      </button>
    </div>
    <div v-if="isOpen" class="detail">
      <div v-if="known" class="drawings">
        <figure v-if="known.startDrawing">
          <img :src="drawingUrl(known.startDrawing)" alt="" />
          <figcaption>Départ</figcaption>
        </figure>
        <figure>
          <img :src="drawingUrl(known.endDrawing)" alt="" />
          <figcaption v-if="hasFreeDrawing">{{ known.startDrawing ? 'Fin' : 'Position' }}</figcaption>
        </figure>
      </div>
      <p v-if="hasFreeDrawing" class="credit">
        Dessin : Everkinetic, Workout Guide, CC BY-SA
      </p>
      <p class="note">
        <strong>{{ muscles }}</strong>. {{ known?.tip ?? 'Exercice que tu as créé.' }}
      </p>
      <div class="between">
        <NumberStepper
          look="deep"
          :value="repsLabel"
          label="par série"
          @less="changeReps(-1)"
          @more="changeReps(1)"
        />
        <button type="button" class="link-button" @click="removeExercise(index)">Retirer</button>
      </div>
    </div>
  </section>
</template>

<style scoped>
section {
  padding: 14px 0;
  border-bottom: 1px solid var(--ligne);
  display: flex;
  flex-wrap: wrap;
  gap: 10px 20px;
}
.head {
  flex: 1 1 320px;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.title {
  flex: 1 1 0;
  min-width: 0;
  text-align: left;
  display: flex;
  align-items: center;
  gap: 10px;
}
.title strong {
  font-size: 18px;
  line-height: 1.12;
}
.sets {
  order: 2;
  flex: 1 1 330px;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  align-content: center;
  gap: 6px;
}
.set {
  min-height: 54px;
  border: var(--trait) solid var(--contour-fort);
  border-radius: var(--rayon-champ);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.set > span {
  font-size: 13px;
  font-weight: 500;
}
.set.current {
  border-color: var(--sport-vif);
  background: var(--sport-vif);
}
.set[aria-pressed='true'] {
  border-color: var(--sport);
  background: var(--sport);
  color: var(--sport-texte);
}
.add {
  border-style: dashed;
  font-size: 20px;
  font-weight: 600;
}
.detail {
  order: 1;
  flex: 1 1 100%;
  padding: 14px 16px 16px;
  border-radius: var(--rayon-carte);
  background: var(--sport);
  color: var(--blanc);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.detail :focus-visible {
  outline-color: var(--blanc);
}
.drawings {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 12px;
}
figure {
  text-align: center;
  font-size: 14px;
  font-weight: 600;
}
img {
  display: block;
  width: 100%;
  height: 146px;
  object-fit: contain;
}
.credit {
  text-align: center;
  font-size: 13px;
}
@media (min-width: 1180px) {
  img {
    height: 210px;
  }
  .detail {
    order: 3;
  }
}
</style>

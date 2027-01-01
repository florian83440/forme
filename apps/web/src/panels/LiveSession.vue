<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import GymExercise from '@/components/GymExercise.vue'
import NumberStepper from '@/components/NumberStepper.vue'
import TemplateChoices from '@/components/TemplateChoices.vue'
import { isWide } from '@/composables/useLayout'
import {
  finishGymSession,
  gymSession,
  measuredGymMinutes,
  previousGymSession,
  repeatPreviousSession,
  startGymSession,
} from '@/composables/useTraining'
import { countDoneSets, liftedKg } from '@/domain/exercises'
import { formatDuration, formatNumber } from '@/domain/format'
import { EFFORTS } from '@/domain/sports'

const MINUTES_STEP = 5
const MAX_MINUTES = 600

const router = useRouter()
const openIndex = ref<number | null>(null)
const isRating = ref(false)
const minutes = ref(0)

const exercises = computed(() => gymSession.value?.exercises ?? [])
const setCount = computed(() => exercises.value.reduce((sum, item) => sum + item.sets.length, 0))
const doneCount = computed(() =>
  exercises.value.reduce((sum, exercise) => sum + countDoneSets(exercise), 0),
)
const volume = computed(() => liftedKg(exercises.value))
const currentIndex = computed(() =>
  exercises.value.findIndex((exercise) => exercise.sets.some(({ isDone }) => !isDone)),
)
const currentSet = (index: number) =>
  index === currentIndex.value ? exercises.value[index]!.sets.findIndex(({ isDone }) => !isDone) : -1

function startRating() {
  minutes.value = measuredGymMinutes()
  isRating.value = true
}
const changeMinutes = (step: number) => {
  minutes.value = Math.min(MAX_MINUTES, Math.max(1, minutes.value + step))
}
async function finish(effort: number) {
  if (!isRating.value) return
  isRating.value = false
  await finishGymSession(effort, minutes.value)
  await router.push('/')
}
</script>

<template>
  <div v-if="!gymSession" class="scroll content empty">
    <h1 class="page-title">Aucune séance de salle en cours</h1>
    <p>Démarre une séance pour noter tes exercices, tes poids et tes séries.</p>
    <button type="button" class="button primary" @click="startGymSession">
      Démarrer une séance
    </button>
    <TemplateChoices />
  </div>
  <div v-else class="screen">
    <header>
      <div class="title">
        <div>
          <p class="note">Séance du jour</p>
          <h1 class="page-title">Salle + sac</h1>
        </div>
        <p class="note">
          <strong>{{ doneCount }}</strong> / {{ setCount }} séries
        </p>
      </div>
      <div class="track">
        <div :style="{ width: `${(doneCount / (setCount || 1)) * 100}%` }" />
      </div>
      <p class="note">
        {{
          volume
            ? `${formatNumber(volume)} kg soulevés`
            : 'Le total soulevé se calcule au fil des séries'
        }}
      </p>
    </header>
    <div class="scroll exercises">
      <div v-if="!exercises.length" class="stack first">
        <p>
          Ta séance est vide.
          {{
            isWide
              ? 'Choisis un exercice dans la liste à droite, tu coches ensuite chaque série faite.'
              : 'Ajoute ton premier exercice, tu coches ensuite chaque série faite.'
          }}
        </p>
        <button
          v-if="previousGymSession"
          type="button"
          class="button primary"
          @click="repeatPreviousSession"
        >
          Reprendre ma dernière séance
        </button>
        <TemplateChoices />
      </div>
      <GymExercise
        v-for="(exercise, index) in exercises"
        :key="`${index}-${exercise.name}`"
        :exercise="exercise"
        :index="index"
        :current-set="currentSet(index)"
        :open="openIndex === index"
        @update:open="openIndex = $event ? index : null"
      />
      <button
        v-if="!isWide"
        type="button"
        class="button add"
        @click="router.push('/seance/exercices')"
      >
        Ajouter un exercice
      </button>
      <p class="small">
        Dessins :
        <a href="https://github.com/bryllim/workout-guide" rel="noopener">Workout Guide</a> (Bryl
        Lim, d’après Everkinetic), recadrés, licence
        <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr" rel="noopener"
          >CC BY-SA 4.0</a
        >
      </p>
    </div>
    <div class="footer">
      <button
        v-if="!isRating"
        type="button"
        class="button primary main"
        :disabled="!doneCount"
        @click="startRating"
      >
        {{ doneCount ? 'Terminer la séance' : 'Coche ta première série' }}
      </button>
      <div v-else class="stack">
        <div class="between">
          <strong>Durée</strong>
          <NumberStepper
            :value="formatDuration(minutes)"
            label="durée de la séance"
            @less="changeMinutes(-MINUTES_STEP)"
            @more="changeMinutes(MINUTES_STEP)"
          />
        </div>
        <div class="between">
          <strong>C’était comment ?</strong>
          <button type="button" class="link-button" @click="isRating = false">
            Continuer la séance
          </button>
        </div>
        <div class="columns four">
          <button
            v-for="effort in EFFORTS"
            :key="effort.value"
            type="button"
            class="button primary rating"
            @click="finish(effort.value)"
          >
            {{ effort.label }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.empty {
  align-items: flex-start;
}
header {
  flex: none;
  padding: 4px var(--marge) 24px;
  background: var(--sport);
  color: var(--sport-texte);
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.title {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}
.title strong {
  font-size: var(--titre);
  font-weight: 600;
  line-height: 1;
}
.track,
.track > div {
  height: 6px;
  border-radius: var(--rayon-jauge);
}
.track {
  background: var(--sport-profond);
  overflow: hidden;
}
.track > div {
  background: var(--sport-vif);
  transition: width 0.3s;
}
.exercises {
  padding: 4px var(--marge) 12px;
}
.first {
  padding: 24px 0 8px;
}
.add {
  width: 100%;
  min-height: 52px;
  margin-top: 16px;
}
.small {
  margin: 14px 0 4px;
}
.rating {
  padding: 0;
  font-size: 15px;
}
@media (min-width: 1180px) {
  header {
    padding-left: 32px;
    padding-right: 32px;
  }
  .exercises {
    padding: 8px 32px 16px;
  }
}
</style>

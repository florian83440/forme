<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import WeekCalendar from '@/components/WeekCalendar.vue'
import WeightSection from '@/components/WeightSection.vue'
import { isWide } from '@/composables/useLayout'
import { countedDays, missingDays } from '@/composables/useNutrition'
import { currentWeight, profile, startWeight, updateProfile } from '@/composables/useProfile'
import { currentSessions, sessions } from '@/composables/useTraining'
import { formatKg, lowerFirst, plural } from '@/domain/format'
import { fiveKmChange, mainLiftChange } from '@/domain/progress'

const doneCount = computed(() => currentSessions.value.filter(({ isDone }) => isDone).length)
const missingSessions = computed(() =>
  Math.max(0, profile.value.targetSessions - doneCount.value),
)
const goalText = (missing: number, unit: string) =>
  missing ? `Plus que ${plural(missing, unit)}` : 'Objectif atteint'

const signed = (value: number, text: string) => (value > 0 ? '+' : value < 0 ? '−' : '') + text
const weightChange = computed(() =>
  startWeight.value && currentWeight.value ? currentWeight.value - startWeight.value : null,
)
const runChange = computed(() => fiveKmChange(sessions.value))
const liftChange = computed(() => mainLiftChange(sessions.value))

const results = computed(() => {
  const list: { value: string; label: string }[] = []
  if (weightChange.value !== null) {
    const kg = formatKg(Math.abs(weightChange.value))
    list.push({ value: signed(weightChange.value, kg), label: 'sur la balance' })
  }
  if (runChange.value !== null) {
    const seconds = `${Math.abs(runChange.value)} s`
    list.push({ value: signed(runChange.value, seconds), label: 'sur 5 km' })
  }
  if (liftChange.value) {
    const { name, gainKg } = liftChange.value
    const kg = formatKg(Math.abs(gainKg), 2)
    list.push({ value: signed(gainKg, kg), label: `en ${lowerFirst(name)}` })
  }
  return list
})
const resultsTitle = computed(() => {
  const isLighter = (weightChange.value ?? 0) < 0
  const isAsStrong = liftChange.value !== null && liftChange.value.gainKg >= 0
  return isLighter && isAsStrong ? 'Plus léger, pas moins fort' : 'Depuis le début'
})
const toggleLightWeekend = () =>
  updateProfile({ isWeekendLight: !profile.value.isWeekendLight })
</script>

<template>
  <div class="scroll">
    <header class="between">
      <h1 class="page-title">Ton bilan</h1>
      <RouterLink
        v-if="!isWide"
        to="/profil"
        class="round-button"
        aria-label="Ton profil et tes objectifs"
      >
        <AppIcon name="person" />
      </RouterLink>
    </header>
    <div class="goals">
      <section class="nutrition">
        <h2>Nutrition</h2>
        <p class="score">
          {{ countedDays }}<span> / {{ profile.targetDays }}</span>
        </p>
        <p class="note">{{ goalText(missingDays, 'jour') }}</p>
      </section>
      <section class="sport">
        <h2>Sport</h2>
        <p class="score">
          {{ doneCount }}<span> / {{ profile.targetSessions }}</span>
        </p>
        <p class="note">{{ goalText(missingSessions, 'séance') }}</p>
      </section>
    </div>
    <div class="content">
      <WeekCalendar />
      <section class="stack">
        <h2 class="section-title">{{ resultsTitle }}</h2>
        <ul v-if="results.length" class="columns three results">
          <li v-for="result in results" :key="result.label">
            <strong class="big-number">{{ result.value }}</strong>
            <span class="muted">{{ result.label }}</span>
          </li>
        </ul>
        <p v-else class="muted">
          Tes résultats s’afficheront ici : poids, 5 km et charges soulevées.
        </p>
      </section>
      <WeightSection />
      <section class="card between">
        <div class="stack tight">
          <h2 id="light-weekend" class="section-title">Week-end en mode léger</h2>
          <p class="note">
            Deux repas ou estimations suffisent samedi et dimanche pour compter la journée.
          </p>
        </div>
        <button
          type="button"
          class="switch"
          role="switch"
          aria-labelledby="light-weekend"
          :aria-checked="profile.isWeekendLight"
          @click="toggleLightWeekend"
        >
          <span><span /></span>
        </button>
      </section>
    </div>
  </div>
</template>

<style scoped>
header {
  padding: max(26px, env(safe-area-inset-top)) var(--marge) 18px;
}
.goals {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.goals > section {
  padding: 16px var(--marge) 18px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.nutrition {
  background: var(--nutrition);
}
.sport {
  background: var(--sport);
  color: var(--sport-texte);
}
.score {
  font-size: 56px;
  letter-spacing: -0.05em;
  font-weight: 600;
  line-height: 0.95;
}
.score span {
  letter-spacing: -0.02em;
  font-size: 28px;
}
.results {
  gap: 12px;
}
.results li {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.switch {
  flex: none;
  width: 60px;
  height: 44px;
  display: grid;
  align-items: center;
}
.switch > span {
  height: 34px;
  padding: 4px;
  border-radius: 17px;
  background: var(--texte-doux);
  display: flex;
}
.switch > span > span {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: var(--blanc);
}
.switch[aria-checked='true'] > span {
  justify-content: flex-end;
  background: var(--nutrition-accent);
}
@media (min-width: 1180px) {
  header,
  .goals > section {
    padding-left: 32px;
    padding-right: 32px;
  }
  .goals > section {
    padding-top: 24px;
    padding-bottom: 24px;
  }
}
</style>

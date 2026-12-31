<script setup lang="ts">
import type { Profile } from '@forme/shared'
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import NumberStepper from '@/components/NumberStepper.vue'
import ProgressBar from '@/components/ProgressBar.vue'
import ScreenHeader from '@/components/ScreenHeader.vue'
import { isWide } from '@/composables/useLayout'
import {
  currentWeight,
  needs,
  profile,
  recordWeight,
  startWeight,
  updateProfile,
} from '@/composables/useProfile'
import { today } from '@/composables/useToday'
import { addDays, formatDate } from '@/domain/dates'
import { formatDecimal, formatKcal, formatKg, formatNumber } from '@/domain/format'
import { forecastGoal, isBelowResting, isGoalVeryLow } from '@/domain/needs'
import { weightProgress } from '@/domain/progress'
import AccountSection from './AccountSection.vue'
import ProfileField from './ProfileField.vue'

const RATES = [0.25, 0.5, 0.75]
const SEXES = [
  { value: 'h', label: 'Homme' },
  { value: 'f', label: 'Femme' },
] as const
const WEEKS_PER_YEAR = 52
const FIRST_KCAL = 2000
const FIRST_PROTEIN = 120

const router = useRouter()
const goBack = () => (window.history.state?.back ? router.back() : router.push('/'))

const remaining = computed(() =>
  profile.value.goalKg && currentWeight.value ? profile.value.goalKg - currentWeight.value : null,
)
const title = computed(() => {
  if (remaining.value === null) return 'Indique ton poids et ton objectif'
  if (!remaining.value) return 'Poids visé atteint'
  const verb = remaining.value < 0 ? 'perdre' : 'prendre'
  return `Encore ${formatKg(Math.abs(remaining.value))} à ${verb}`
})
const explanation = computed(() => {
  const { goalKg, targetKcal } = profile.value
  if (!needs.value || !goalKg || !currentWeight.value || !targetKcal) {
    return 'Complète les cases ci-dessous pour calculer tes besoins.'
  }
  if (!needs.value.direction) {
    return `Tu dépenses environ ${formatKcal(Math.round(needs.value.total / 50) * 50)} par jour.`
  }
  const forecast = forecastGoal(needs.value, currentWeight.value, goalKg)
  if (!forecast) return `Avec ${formatKcal(targetKcal)} par jour, tu ne vas pas vers ton poids visé.`
  const date = formatDate(addDays(today.value, forecast.weeks * 7), {
    day: 'numeric',
    month: 'long',
    ...(forecast.weeks > WEEKS_PER_YEAR && { year: 'numeric' }),
  })
  const pace = formatDecimal(forecast.pacePerWeekKg)
  return `Avec ${formatKcal(targetKcal)} par jour, environ ${pace} kg par semaine : ${formatKg(goalKg)} vers le ${date}.`
})
const warning = computed(() => {
  const { goalKg, heightCm, targetKcal } = profile.value
  if (goalKg && heightCm && isGoalVeryLow(goalKg, heightCm)) {
    return 'Ce poids visé est très bas pour ta taille. Parles-en à un médecin avant de te lancer.'
  }
  if (needs.value && targetKcal && isBelowResting(targetKcal, needs.value)) {
    const resting = formatKcal(Math.round(needs.value.resting / 50) * 50)
    return `C’est moins que ce que ton corps dépense au repos (${resting} environ). Remonte un peu pour garder ton muscle.`
  }
  return ''
})

const rateSign = computed(() => ((needs.value?.direction ?? -1) > 0 ? '+' : '−'))
async function pickRate(ratePerWeekKg: number) {
  await updateProfile({ ratePerWeekKg })
  if (needs.value) await updateProfile({ targetKcal: needs.value.advisedKcal })
}

type TargetKey = 'targetKcal' | 'targetProtein' | 'targetDays' | 'targetSessions'
const targets = computed(() => {
  const { targetKcal, targetProtein, targetDays, targetSessions } = profile.value
  const advised = needs.value
  return [
    {
      key: 'targetKcal' as TargetKey,
      label: 'Calories',
      value: targetKcal ? formatNumber(targetKcal) : 'À fixer',
      detail: advised ? `Conseillé : ${formatNumber(advised.advisedKcal)}` : 'par jour',
      current: targetKcal ?? advised?.advisedKcal ?? FIRST_KCAL,
      step: 50,
      min: 1200,
      max: 5000,
    },
    {
      key: 'targetProtein' as TargetKey,
      label: 'Protéines',
      value: targetProtein ? `${targetProtein} g` : 'À fixer',
      detail: advised ? `Conseillé : ${advised.advisedProtein} g` : 'par jour',
      current: targetProtein ?? advised?.advisedProtein ?? FIRST_PROTEIN,
      step: 5,
      min: 40,
      max: 300,
    },
    {
      key: 'targetDays' as TargetKey,
      label: 'Jours notés',
      value: `${targetDays} sur 7`,
      detail: 'par semaine',
      current: targetDays,
      step: 1,
      min: 1,
      max: 7,
    },
    {
      key: 'targetSessions' as TargetKey,
      label: 'Séances',
      value: String(targetSessions),
      detail: 'par semaine',
      current: targetSessions,
      step: 1,
      min: 1,
      max: 14,
    },
  ]
})
function changeTarget(target: (typeof targets.value)[number], direction: 1 | -1) {
  const next = target.current + direction * target.step
  const value = Math.min(target.max, Math.max(target.min, next))
  return updateProfile({ [target.key]: value } as Partial<Profile>)
}
const canTakeAdvice = computed(
  () =>
    needs.value !== null &&
    (profile.value.targetKcal !== needs.value.advisedKcal ||
      profile.value.targetProtein !== needs.value.advisedProtein),
)
const takeAdvice = () =>
  updateProfile({
    targetKcal: needs.value!.advisedKcal,
    targetProtein: needs.value!.advisedProtein,
  })
</script>

<template>
  <div class="screen">
    <ScreenHeader
      title="Profil et objectifs"
      tone="nutrition"
      :has-back="!isWide"
      @back="goBack"
    />
    <div class="scroll content">
      <section class="stack" aria-live="polite">
        <h2 class="section-title">{{ title }}</h2>
        <ProgressBar
          :percent="weightProgress(startWeight, currentWeight, profile.goalKg)"
          color="var(--sport-accent)"
        />
        <p class="between muted">
          <span>{{ startWeight ? `Départ ${formatKg(startWeight)}` : 'Départ à remplir' }}</span>
          <span>
            {{ profile.goalKg ? `Objectif ${formatKg(profile.goalKg)}` : 'Objectif à remplir' }}
          </span>
        </p>
        <p class="note">{{ explanation }}</p>
      </section>

      <section class="stack">
        <h2 class="section-title">Toi</h2>
        <div class="columns two fields">
          <ProfileField
            label="Poids actuel"
            unit="kg"
            :value="currentWeight"
            :min="25"
            :max="400"
            @save="recordWeight"
          />
          <ProfileField
            label="Poids visé"
            unit="kg"
            :value="profile.goalKg"
            :min="25"
            :max="400"
            @save="updateProfile({ goalKg: $event })"
          />
          <ProfileField
            label="Taille"
            unit="cm"
            :value="profile.heightCm"
            :min="100"
            :max="250"
            @save="updateProfile({ heightCm: $event })"
          />
          <ProfileField
            label="Âge"
            unit="ans"
            :value="profile.ageYears"
            :min="10"
            :max="120"
            is-integer
            @save="updateProfile({ ageYears: $event })"
          />
        </div>
        <strong id="sex-label">Sexe, pour affiner le calcul (facultatif)</strong>
        <div class="columns two" role="group" aria-labelledby="sex-label">
          <button
            v-for="sex in SEXES"
            :key="sex.value"
            type="button"
            class="option"
            :aria-pressed="profile.sex === sex.value"
            @click="updateProfile({ sex: profile.sex === sex.value ? null : sex.value })"
          >
            {{ sex.label }}
          </button>
        </div>
        <template v-if="needs?.direction">
          <strong id="rate-label">Rythme par semaine</strong>
          <div class="columns three" role="group" aria-labelledby="rate-label">
            <button
              v-for="rate in RATES"
              :key="rate"
              type="button"
              class="option"
              :aria-pressed="profile.ratePerWeekKg === rate"
              @click="pickRate(rate)"
            >
              {{ rateSign }}{{ formatDecimal(rate, 2) }} kg
            </button>
          </div>
        </template>
      </section>

      <section>
        <h2 class="section-title">Tes objectifs</h2>
        <ul>
          <li v-for="target in targets" :key="target.key" class="list-row">
            <span class="texts">
              <strong>{{ target.label }}</strong>
              <span class="muted">{{ target.detail }}</span>
            </span>
            <NumberStepper
              :value="target.value"
              :label="target.label"
              @less="changeTarget(target, -1)"
              @more="changeTarget(target, 1)"
            />
          </li>
        </ul>
        <button v-if="canTakeAdvice" type="button" class="button primary advice" @click="takeAdvice">
          Prendre les valeurs conseillées
        </button>
      </section>
      <p v-if="warning" class="info" role="status">{{ warning }}</p>
      <p class="small">
        Conseils estimés avec la formule de Mifflin-St Jeor et ton nombre de séances. Ajuste-les
        selon ta balance au bout de deux ou trois semaines.
      </p>
      <AccountSection />
    </div>
  </div>
</template>

<style scoped>
.fields {
  gap: 12px;
}
.advice {
  width: 100%;
  margin-top: 16px;
}
</style>

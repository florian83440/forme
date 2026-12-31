<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import ScreenHeader from '@/components/ScreenHeader.vue'
import { goToGym } from '@/composables/useCoach'
import { isWide } from '@/composables/useLayout'
import {
  dropSession,
  formKm,
  formMinutes,
  formSport as sport,
  isFormAhead,
  resetSessionForm,
  sessionForm,
  submitSessionForm,
  writeSessionText,
} from '@/composables/useSessionForm'
import { allSports } from '@/composables/useSports'
import { today } from '@/composables/useToday'
import { completePastExercises, gymSession, startGymSession } from '@/composables/useTraining'
import {
  formatLongDate,
  formatShortDate,
  SHORT_DAY_NAMES,
  startOfWeek,
  weekDates,
} from '@/domain/dates'
import { formatDuration, formatNumber } from '@/domain/format'
import { sessionLoad } from '@/domain/load'
import { describePace, EFFORTS, nearestEffort } from '@/domain/sports'

const router = useRouter()
const isSaving = ref(false)
const isConfirmingDrop = ref(false)

const monday = computed(() => startOfWeek(sessionForm.date))
const days = computed(() => weekDates(monday.value))
const isCurrentWeek = computed(() => monday.value === startOfWeek(today.value))
/** Une séance passée peut utiliser un sport retiré de la liste : il reste proposé pour elle. */
const sportOptions = computed(() =>
  allSports.value.filter(({ id, isActive }) => isActive || id === sport.value.id),
)

const summary = computed(() => {
  if (!formMinutes.value) return 'Indique la durée pour calculer la charge.'
  const load = sessionLoad({ minutes: formMinutes.value, effort: sessionForm.effort })
  const pace = describePace(sport.value.id, formMinutes.value, formKm.value)
  const effect = isFormAhead.value
    ? 'Elle comptera une fois la séance faite.'
    : 'Elle compte dans ta semaine et tes muscles.'
  return `Charge ${formatNumber(load)}. ${pace ? `${pace}. ` : ''}${effect}`
})
const submitLabel = computed(() => {
  if (!sport.value.id) return 'Choisis d’abord tes sports'
  if (!formMinutes.value) return 'Indique la durée'
  const verb = isFormAhead.value ? 'Prévoir' : 'Noter'
  return `${verb} : ${sport.value.name.toLowerCase()}, ${formatDuration(formMinutes.value)}`
})
/** Le détail par exercice se remplit pour la séance de salle du jour. */
const canDetail = computed(
  () =>
    sport.value.id === 'gym' &&
    sessionForm.date === today.value &&
    (sessionForm.id === null || sessionForm.id === gymSession.value?.id),
)

/** Une séance de salle déjà faite se détaille après coup, quel que soit le jour. */
const canDetailLater = computed(() => sport.value.id === 'gym' && !isFormAhead.value)

const close = () => {
  resetSessionForm()
  return router.push('/sport')
}
async function save() {
  if (isSaving.value) return
  isSaving.value = true
  try {
    await submitSessionForm()
    await close()
  } finally {
    isSaving.value = false
  }
}
async function saveAndDetail() {
  if (isSaving.value) return
  isSaving.value = true
  try {
    const id = await submitSessionForm()
    if (!id) return
    await completePastExercises(id)
    await router.push(`/sport/seance/${id}`)
  } finally {
    isSaving.value = false
  }
}
async function drop() {
  if (!isConfirmingDrop.value) {
    isConfirmingDrop.value = true
    return
  }
  isConfirmingDrop.value = false
  await dropSession()
  await close()
}
async function detail() {
  await startGymSession()
  resetSessionForm()
  await goToGym()
}
onBeforeUnmount(() => resetSessionForm())
</script>

<template>
  <form class="screen" @submit.prevent="save">
    <ScreenHeader
      :title="sessionForm.id ? 'Modifier la séance' : 'Ajouter une séance'"
      tone="sport"
      :has-back="!isWide || sessionForm.id !== null"
      @back="close"
    />
    <div class="scroll content">
      <label class="field section-title">
        Écris ta séance
        <input
          class="input"
          autocomplete="off"
          maxlength="200"
          placeholder="course 6 km 32 min dur"
          :value="sessionForm.text"
          @input="writeSessionText(($event.target as HTMLInputElement).value)"
        />
      </label>
      <p v-if="!sportOptions.length" class="info">
        Aucun sport pour l’instant. <RouterLink to="/profil">Choisis tes sports</RouterLink> pour
        ajouter une séance.
      </p>
      <div v-else class="sports" role="group" aria-label="Sport">
        <button
          v-for="option in sportOptions"
          :key="option.id"
          type="button"
          class="option"
          :aria-pressed="option.id === sport.id"
          @click="sessionForm.sport = option.id"
        >
          {{ option.name }}
        </button>
      </div>
      <div class="stack">
        <p v-if="!isCurrentWeek" class="note">Semaine du {{ formatShortDate(monday) }}</p>
        <div class="columns seven" role="group" aria-label="Jour">
          <button
            v-for="(date, index) in days"
            :key="date"
            type="button"
            class="option"
            :aria-label="formatLongDate(date)"
            :aria-pressed="date === sessionForm.date"
            @click="sessionForm.date = date"
          >
            {{ SHORT_DAY_NAMES[index] }}
          </button>
        </div>
      </div>
      <div class="columns two measures">
        <label class="field">
          Durée
          <span class="input with-unit">
            <input v-model="sessionForm.minutes" inputmode="numeric" autocomplete="off" />min
          </span>
        </label>
        <label v-if="sport.hasDistance" class="field">
          Distance
          <span class="input with-unit">
            <input v-model="sessionForm.km" inputmode="decimal" autocomplete="off" />km
          </span>
        </label>
      </div>
      <div class="stack">
        <strong id="effort-label">{{ isFormAhead ? 'Effort prévu' : 'Ton ressenti' }}</strong>
        <div class="columns four" role="group" aria-labelledby="effort-label">
          <button
            v-for="effort in EFFORTS"
            :key="effort.value"
            type="button"
            class="option"
            :aria-pressed="effort === nearestEffort(sessionForm.effort)"
            @click="sessionForm.effort = effort.value"
          >
            {{ effort.label }}
          </button>
        </div>
      </div>
      <p class="info" aria-live="polite">{{ summary }}</p>
      <button v-if="canDetail" type="button" class="button" @click="detail">
        Faire la séance en direct
      </button>
      <button
        v-if="canDetailLater"
        type="button"
        class="button"
        :disabled="!formMinutes || isSaving"
        @click="saveAndDetail"
      >
        {{ formMinutes ? 'Noter les exercices faits' : 'Indique la durée pour noter les exercices' }}
      </button>
      <button v-if="sessionForm.id" type="button" class="link-button" @click="drop">
        {{ isConfirmingDrop ? 'Confirmer la suppression' : 'Supprimer cette séance' }}
      </button>
    </div>
    <div class="footer">
      <button type="submit" class="button primary main" :disabled="!formMinutes || !sport.id || isSaving">
        {{ submitLabel }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.sports {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.sports > .option {
  padding: 0 14px;
}
.measures {
  gap: 12px;
}
.with-unit {
  padding: 0 14px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
}
.with-unit:focus-within {
  outline: 3px solid var(--charbon);
  outline-offset: 2px;
}
.with-unit input {
  flex: 1 1 0;
  min-width: 0;
  width: 100%;
  height: 48px;
  padding: 0;
  border: 0;
  outline: 0;
  background: none;
  font-size: 22px;
  font-weight: 600;
}
</style>

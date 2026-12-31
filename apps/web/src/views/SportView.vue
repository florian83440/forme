<script setup lang="ts">
import { computed, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'
import BodySection from '@/components/BodySection.vue'
import ExerciseProgress from '@/components/ExerciseProgress.vue'
import FitnessSection from '@/components/FitnessSection.vue'
import LoadBars from '@/components/LoadBars.vue'
import SegmentedControl from '@/components/SegmentedControl.vue'
import SportTally from '@/components/SportTally.vue'
import WeekSwitcher from '@/components/WeekSwitcher.vue'
import { goToGym, gymAction } from '@/composables/useCoach'
import { openSessionForm } from '@/composables/useSessionForm'
import { findSport } from '@/composables/useSports'
import { today } from '@/composables/useToday'
import {
  gymSession,
  shownMonday,
  shownSessions,
  weekOffset,
  type SavedSession,
} from '@/composables/useTraining'
import { DAY_NAMES, SHORT_DAY_NAMES, weekdayIndex } from '@/domain/dates'
import { describeSession } from '@/domain/sessionText'

const TABS = [
  { value: 'week', label: 'Semaine' },
  { value: 'load', label: 'Charge' },
  { value: 'body', label: 'Corps' },
] as const
type Tab = (typeof TABS)[number]['value']

const route = useRoute()
const router = useRouter()
const tab = computed<Tab>({
  get: () => route.name as Tab,
  set: (name) => void router.replace({ name }),
})
const doneCount = computed(() => shownSessions.value.filter((session) => session.isDone).length)
const isGym = (session: SavedSession) => gymSession.value?.id === session.id
const canLogNow = (session: SavedSession) =>
  !session.isDone && (session.date === today.value || isGym(session))

onBeforeUnmount(() => {
  weekOffset.value = 0
})
</script>

<template>
  <div class="screen">
    <header>
      <div class="title">
        <h1 class="page-title">Entraînement</h1>
        <p class="note">
          <strong>{{ doneCount }}</strong> / {{ shownSessions.length }}
          <span class="sr-only">séances faites</span>
        </p>
      </div>
      <SegmentedControl v-model="tab" :options="TABS" label="Vue" look="on-sport" />
      <SportTally v-if="tab === 'week'" />
    </header>
    <div v-if="tab === 'week'" class="scroll week">
      <WeekSwitcher />
      <p v-if="!shownSessions.length" class="info">
        Rien de prévu cette semaine-là. Ajoute une séance faite ou à venir.
      </p>
      <ul>
        <li v-for="session in shownSessions" :key="session.id">
          <button
            type="button"
            class="edit"
            :aria-label="`Modifier ${findSport(session.sport).name}, ${DAY_NAMES[weekdayIndex(session.date)]}`"
            @click="openSessionForm(session)"
          >
            <span class="day">{{ SHORT_DAY_NAMES[weekdayIndex(session.date)] }}</span>
            <span class="texts">
              <strong>{{ findSport(session.sport).name }}</strong>
              <span class="muted">
                {{ session.isDone ? '' : 'Prévu, ' }}{{ describeSession(session) }}
              </span>
            </span>
          </button>
          <span v-if="session.isDone" class="done" role="img" aria-label="Faite">
            <AppIcon name="check" :stroke="2.6" />
          </span>
          <button
            v-else-if="canLogNow(session)"
            type="button"
            class="log"
            @click="isGym(session) ? goToGym() : openSessionForm(session)"
          >
            {{ isGym(session) ? gymAction(session) : 'Noter' }}
          </button>
        </li>
      </ul>
      <button
        type="button"
        class="button primary main"
        data-tour="add-session"
        @click="openSessionForm(weekOffset ? shownMonday : today)"
      >
        Ajouter une séance
      </button>
      <button
        v-if="findSport('gym').isActive"
        type="button"
        class="button templates"
        @click="router.push('/seance/types')"
      >
        Mes séances types
      </button>
    </div>
    <div v-else-if="tab === 'load'" class="scroll sections">
      <FitnessSection :height="150" />
      <ExerciseProgress />
      <LoadBars has-details />
    </div>
    <div v-else class="scroll sections"><BodySection :height="316" /></div>
  </div>
</template>

<style scoped>
header {
  flex: none;
  padding: max(26px, env(safe-area-inset-top)) var(--marge) 18px;
  background: var(--sport);
  color: var(--sport-texte);
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.title {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}
.title strong {
  font-size: 30px;
  font-weight: 600;
  line-height: 1;
}
.week {
  padding: 6px var(--marge) 16px;
}
li {
  min-height: 74px;
  border-bottom: 1px solid var(--ligne);
  display: flex;
  align-items: center;
  gap: 12px;
}
.edit {
  flex: 1 1 0;
  min-width: 0;
  min-height: 74px;
  text-align: left;
  display: flex;
  align-items: center;
  gap: 14px;
}
.day {
  flex: none;
  width: 42px;
  font-size: 17px;
  font-weight: 600;
}
.edit strong {
  font-size: 17px;
  font-weight: 600;
}
.done {
  flex: none;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--sport-vif);
  color: var(--charbon);
  display: grid;
  place-items: center;
}
.log {
  flex: none;
  min-height: 46px;
  padding: 0 18px;
  border-radius: var(--rayon-bouton);
  background: var(--sport-vif);
  color: var(--charbon);
  font-weight: 600;
}
.main {
  margin-top: 16px;
}
.templates {
  width: 100%;
  margin-top: 8px;
}
.sections > * {
  padding: 18px var(--marge);
}
.sections > * + * {
  border-top: 1px solid var(--ligne);
}
</style>

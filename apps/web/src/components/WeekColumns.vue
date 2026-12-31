<script setup lang="ts">
import { computed } from 'vue'
import { goToGym, gymAction } from '@/composables/useCoach'
import { openSessionForm } from '@/composables/useSessionForm'
import { today } from '@/composables/useToday'
import {
  currentMonday,
  currentSessions,
  gymSession,
  shownMonday,
  shownSessions,
  type SavedSession,
} from '@/composables/useTraining'
import { DAY_NAMES, SHORT_DAY_NAMES, weekDates } from '@/domain/dates'
import { describeSession } from '@/domain/sessionText'
import { sportOf } from '@/domain/sports'
import AppIcon from './AppIcon.vue'

/** Sept colonnes. Version compacte sur l'accueil : le nom du sport, sans action. */
const props = defineProps<{ isCompact?: boolean }>()

const days = computed(() => {
  const monday = props.isCompact ? currentMonday.value : shownMonday.value
  const sessions = props.isCompact ? currentSessions.value : shownSessions.value
  return weekDates(monday).map((date, index) => ({
    date,
    short: SHORT_DAY_NAMES[index]!,
    name: DAY_NAMES[index]!,
    number: Number(date.slice(8)),
    isToday: date === today.value,
    sessions: sessions.filter((session) => session.date === date),
  }))
})
const isGym = (session: SavedSession) => gymSession.value?.id === session.id
const canLogNow = (session: SavedSession) =>
  !session.isDone && (session.date === today.value || isGym(session))
const state = (session: SavedSession) => [
  session.sport,
  { done: session.isDone, now: canLogNow(session) },
]
</script>

<template>
  <div class="columns seven" :class="{ compact: isCompact }">
    <section
      v-for="day in days"
      :key="day.date"
      class="day"
      :class="{ today: day.isToday }"
      :aria-label="`${day.name}${day.isToday ? ', aujourd’hui' : ''}`"
    >
      <p class="between">
        <strong>{{ day.short }}</strong>
        <strong v-if="!isCompact" class="number">{{ day.number }}</strong>
      </p>
      <template v-if="isCompact">
        <span v-for="session in day.sessions" :key="session.id" class="tag" :class="state(session)">
          {{ sportOf(session.sport).short }}
          <span class="sr-only">{{ session.isDone ? 'faite' : 'prévue' }}</span>
        </span>
      </template>
      <template v-else>
        <div v-for="session in day.sessions" :key="session.id" class="session" :class="state(session)">
          <button
            type="button"
            class="edit"
            :aria-label="`Modifier ${sportOf(session.sport).name}, ${day.name}`"
            @click="openSessionForm(session)"
          >
            <strong>{{ sportOf(session.sport).name }}</strong>
            <span>{{ describeSession(session) }}</span>
            <span v-if="session.isDone" class="check" role="img" aria-label="Faite">
              <AppIcon name="check" :size="18" :stroke="3" />
            </span>
          </button>
          <button
            v-if="canLogNow(session)"
            type="button"
            class="log"
            @click="isGym(session) ? goToGym() : openSessionForm(session)"
          >
            {{ isGym(session) ? gymAction(session) : 'Noter' }}
          </button>
        </div>
        <button
          type="button"
          class="add"
          :aria-label="`Ajouter une séance ${day.name}`"
          @click="openSessionForm(day.date)"
        >
          +
        </button>
      </template>
    </section>
  </div>
</template>

<style scoped>
/* Une couleur par sport : pleine si la séance est faite, pâle si elle est prévue. */
.gym {
  --plein: var(--vif-orange);
  --pale: var(--vif-orange-pale);
  --texte-plein: var(--charbon);
}
.combat {
  --plein: var(--vif-prune);
  --pale: var(--vif-prune-pale);
  --texte-plein: var(--blanc);
}
.run {
  --plein: var(--vif-bleu);
  --pale: var(--vif-bleu-pale);
  --texte-plein: var(--blanc);
}
.ride {
  --plein: var(--vif-vert);
  --pale: var(--vif-vert-pale);
  --texte-plein: var(--blanc);
}
.day {
  min-width: 0;
  min-height: 252px;
  padding: 12px 6px 6px;
  border-radius: var(--rayon-champ);
  background: var(--vif-navigation);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.day.today {
  background: var(--vif-soleil-pale);
}
.day > p {
  padding: 0 6px;
  font-size: 15px;
}
.day > p strong {
  font-weight: 600;
}
.day > p .number {
  font-size: 20px;
  line-height: 1;
}
.compact .day {
  min-height: 0;
  padding: 8px 6px;
  border-radius: 16px;
  gap: 6px;
}
.compact .day > p {
  padding: 0;
  font-size: 14px;
}
.session,
.tag {
  border: 2px solid var(--pale);
  background: var(--pale);
  color: var(--charbon);
}
.session.now,
.tag.now {
  border-color: var(--plein);
}
.session.done,
.tag.done {
  border-color: var(--plein);
  background: var(--plein);
  color: var(--texte-plein);
}
.tag {
  padding: 5px 7px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.2;
}
.session {
  border-radius: 16px;
  display: flex;
  flex-direction: column;
}
.edit {
  min-height: 104px;
  padding: 10px;
  text-align: left;
  font-size: 14px;
  line-height: 1.3;
  display: flex;
  flex-direction: column;
  gap: 4px;
  overflow-wrap: anywhere;
}
.edit strong {
  font-size: 15px;
  line-height: 1.2;
}
.check {
  width: 26px;
  height: 26px;
  margin-top: auto;
  border-radius: 50%;
  background: var(--blanc);
  color: var(--charbon);
  display: grid;
  place-items: center;
}
.log {
  min-height: 44px;
  margin: 0 4px 4px;
  border-radius: 22px;
  background: var(--plein);
  color: var(--texte-plein);
  font-size: 14px;
  font-weight: 700;
}
.add {
  min-height: 44px;
  margin-top: auto;
  color: var(--texte-doux);
  font-size: 22px;
  font-weight: 600;
  line-height: 1;
}
</style>

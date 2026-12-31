<script setup lang="ts">
import { computed } from 'vue'
import { goToGym, gymAction } from '@/composables/useCoach'
import { openSessionForm } from '@/composables/useSessionForm'
import { findSport } from '@/composables/useSports'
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
  findSport(session.sport).color,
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
          {{ findSport(session.sport).name }}
          <span class="sr-only">{{ session.isDone ? 'faite' : 'prévue' }}</span>
        </span>
      </template>
      <template v-else>
        <div v-for="session in day.sessions" :key="session.id" class="session" :class="state(session)">
          <button
            type="button"
            class="edit"
            :aria-label="`Modifier ${findSport(session.sport).name}, ${day.name}`"
            @click="openSessionForm(session)"
          >
            <strong>{{ findSport(session.sport).name }}</strong>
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
/* Une couleur par sport : un point si la séance est prévue, une teinte et une coche si elle est faite. */
.orange {
  --plein: var(--orange-fonce);
  --pale: var(--orange-pale);
}
.violet {
  --plein: var(--violet);
  --pale: var(--violet-pale);
}
.blue {
  --plein: var(--bleu);
  --pale: var(--bleu-pale);
}
.green {
  --plein: var(--sapin);
  --pale: var(--vert-pale);
}
.day {
  min-width: 0;
  min-height: 252px;
  padding: 12px 6px 6px;
  border-radius: var(--rayon-champ);
  border: 1px solid var(--ligne);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.day.today {
  border-color: var(--sport-accent);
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
  gap: 6px;
}
.compact .day > p {
  padding: 0;
  font-size: 14px;
}
.session,
.tag {
  border: 1px solid var(--contour);
  border-radius: var(--rayon-champ);
}
.session.now,
.tag.now {
  border-color: var(--plein);
}
.session.done,
.tag.done {
  border-color: var(--pale);
  background: var(--pale);
}
.edit > strong::before,
.tag::before {
  content: '';
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-right: 6px;
  border-radius: 50%;
  background: var(--plein);
}
.tag {
  padding: 5px 7px;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.2;
  overflow-wrap: anywhere;
}
.session {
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
  background: var(--plein);
  color: var(--blanc);
  display: grid;
  place-items: center;
}
.log {
  min-height: 44px;
  margin: 0 4px 4px;
  border-radius: var(--rayon-champ);
  background: var(--action);
  color: var(--action-texte);
  font-size: 14px;
  font-weight: 600;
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

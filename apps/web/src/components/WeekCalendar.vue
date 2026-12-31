<script setup lang="ts">
import { computed } from 'vue'
import { PAST_WEEKS } from '@/composables/useFitness'
import { openMealEditor } from '@/composables/useMealEditor'
import { isDayCounted } from '@/composables/useNutrition'
import { today } from '@/composables/useToday'
import { currentMonday, doneSessions } from '@/composables/useTraining'
import { addDays, DAY_NAMES, formatLongDate, formatShortDate, weekDates } from '@/domain/dates'
import AppIcon from './AppIcon.vue'

const sportDates = computed(() => new Set(doneSessions.value.map((session) => session.date)))
const weeks = computed(() =>
  Array.from({ length: PAST_WEEKS + 1 }, (_, index) => {
    const monday = addDays(currentMonday.value, (index - PAST_WEEKS) * 7)
    const isCurrent = index === PAST_WEEKS
    return {
      label: isCurrent ? 'Cette sem.' : formatShortDate(monday),
      isCurrent,
      days: weekDates(monday).map((date) => {
        const isCounted = isDayCounted(date)
        const hasSport = sportDates.value.has(date)
        const status =
          (isCounted ? 'journée notée' : 'journée non notée') + (hasSport ? ', séance faite' : '')
        return {
          date,
          isCounted,
          hasSport,
          isToday: date === today.value,
          isFuture: date > today.value,
          hint: `${formatLongDate(date)} : ${status}. Noter un repas ce jour-là`,
        }
      }),
    }
  }),
)
</script>

<template>
  <section class="stack">
    <ul class="legend muted">
      <li>
        <span class="circle counted"><AppIcon name="check" :size="14" :stroke="3" /></span>
        Journée notée
      </li>
      <li><span class="bar sport" />Séance faite</li>
    </ul>
    <div class="grid" role="group" aria-label="Six dernières semaines">
      <span />
      <span v-for="name in DAY_NAMES" :key="name" class="initial" aria-hidden="true">
        {{ name.charAt(0).toUpperCase() }}
      </span>
      <template v-for="week in weeks" :key="week.label">
        <span class="label" :class="{ current: week.isCurrent }">{{ week.label }}</span>
        <button
          v-for="day in week.days"
          :key="day.date"
          type="button"
          :disabled="day.isFuture"
          :aria-label="day.hint"
          @click="openMealEditor(undefined, day.date)"
        >
          <span
            class="circle"
            :class="{ counted: day.isCounted, today: day.isToday, future: day.isFuture }"
          >
            <AppIcon v-if="day.isCounted" name="check" :size="16" :stroke="2.6" />
          </span>
          <span class="bar" :class="{ sport: day.hasSport }" />
        </button>
      </template>
    </div>
    <p class="muted">Un oubli ? Touche un jour pour noter ses repas.</p>
  </section>
</template>

<style scoped>
.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 18px;
}
.legend li {
  display: flex;
  align-items: center;
  gap: 7px;
}
.grid {
  display: grid;
  grid-template-columns: 70px repeat(7, minmax(0, 1fr));
  align-items: center;
}
.initial {
  text-align: center;
  font-size: 14px;
  font-weight: 600;
  color: var(--texte-doux);
}
.label {
  font-size: 14px;
  font-weight: 500;
}
.label.current {
  font-weight: 600;
}
button {
  min-height: 44px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
}
.circle {
  width: 22px;
  height: 22px;
  border: var(--trait) solid var(--contour-fort);
  border-radius: 50%;
  display: grid;
  place-items: center;
}
.circle.today {
  border-color: var(--charbon);
}
.circle.future {
  border-color: var(--ligne);
}
.circle.counted {
  border-color: var(--nutrition-accent);
  background: var(--nutrition-accent);
  color: var(--blanc);
}
.bar {
  width: 22px;
  height: 3px;
  border-radius: 2px;
}
.bar.sport {
  background: var(--sport-accent);
}
</style>

<script setup lang="ts">
import type { Meal } from '@forme/shared'
import { computed } from 'vue'
import {
  openMealEditor,
  openPlannedMeal,
  planDate,
} from '@/composables/useMealEditor'
import { favorites, loggedMeal, planMeal, plannedMeal } from '@/composables/useNutrition'
import { profile } from '@/composables/useProfile'
import { today } from '@/composables/useToday'
import {
  addDays,
  DAYS_PER_WEEK,
  formatDate,
  formatLongDate,
  type IsoDate,
} from '@/domain/dates'
import { formatKcal, formatNumber, upperFirst } from '@/domain/format'
import { describeMeal, SLOTS, sumTotals, usualToDraft } from '@/domain/nutrition'

/** Aujourd'hui, un repas déjà noté remplace celui qui était prévu. */
const mealsOf = (date: IsoDate): (Meal | null)[] =>
  SLOTS.map(
    (_, slot) =>
      (date === today.value ? loggedMeal(date, slot) : null) ?? plannedMeal(date, slot),
  )

const days = computed(() =>
  Array.from({ length: DAYS_PER_WEEK }, (_, index) => {
    const date = addDays(today.value, index)
    return { date, count: mealsOf(date).filter(Boolean).length }
  }),
)
const meals = computed(() => mealsOf(planDate.value))
const totals = computed(() => sumTotals(meals.value.filter((meal) => meal !== null)))
const summary = computed(() => {
  if (!totals.value.kcal) return 'Rien de prévu pour l’instant'
  const { targetKcal, targetProtein } = profile.value
  const kcal = formatKcal(totals.value.kcal) + (targetKcal ? ` sur ${formatNumber(targetKcal)}` : '')
  const protein =
    `${Math.round(totals.value.protein)} g de protéines` +
    (targetProtein ? ` sur ${targetProtein}` : '')
  return `${kcal} et ${protein}`
})
const isEaten = (slot: number) =>
  planDate.value === today.value && loggedMeal(today.value, slot) !== null

const previousMeals = computed(() => mealsOf(addDays(planDate.value, -1)))
const canCopy = computed(
  () =>
    planDate.value > today.value &&
    previousMeals.value.some((meal, slot) => meal && !meals.value[slot]),
)
const canFill = computed(() =>
  meals.value.some((meal, slot) => !meal && favorites.value[slot]),
)

async function copyPreviousDay() {
  for (const [slot, meal] of previousMeals.value.entries()) {
    if (meal && !meals.value[slot]) await planMeal(planDate.value, slot, meal)
  }
}
async function fillWithUsuals() {
  for (const [slot, favorite] of favorites.value.entries()) {
    if (favorite && !meals.value[slot]) {
      await planMeal(planDate.value, slot, usualToDraft(favorite))
    }
  }
}
const open = (slot: number) =>
  isEaten(slot) ? openMealEditor(slot) : openPlannedMeal(slot, planDate.value)
</script>

<template>
  <div class="scroll content plan">
    <div class="columns seven days">
      <button
        v-for="day in days"
        :key="day.date"
        type="button"
        class="day"
        :aria-pressed="day.date === planDate"
        :aria-label="`${formatLongDate(day.date)}, ${day.count} repas sur 4`"
        @click="planDate = day.date"
      >
        <span>{{ formatDate(day.date, { weekday: 'short' }) }}</span>
        <strong>{{ formatDate(day.date, { day: 'numeric' }) }}</strong>
        <span class="filling"><span :style="{ width: `${(day.count / 4) * 100}%` }" /></span>
      </button>
    </div>
    <div class="stack tight">
      <h2 class="section-title">{{ upperFirst(formatLongDate(planDate)) }}</h2>
      <p class="muted">{{ summary }}</p>
    </div>
    <ul>
      <li v-for="(meal, slot) in meals" :key="slot">
        <button type="button" class="list-row" @click="open(slot)">
          <span class="texts">
            <span class="muted">
              {{ SLOTS[slot]!.label }}{{ isEaten(slot) ? `, déjà ${SLOTS[slot]!.noted}` : '' }}
            </span>
            <strong>{{ meal ? describeMeal(slot, meal) : 'À prévoir' }}</strong>
          </span>
          <span class="side" :class="{ todo: !meal }">
            {{ meal ? formatKcal(meal.kcal) : 'Ajouter' }}
          </span>
        </button>
      </li>
    </ul>
    <div class="stack">
      <button v-if="canCopy" type="button" class="button" @click="copyPreviousDay">
        Reprendre les repas de la veille
      </button>
      <button v-if="canFill" type="button" class="button primary" @click="fillWithUsuals">
        Compléter avec mes habituels
      </button>
    </div>
  </div>
</template>

<style scoped>
.plan {
  gap: 14px;
}
.days {
  gap: 4px;
}
.day {
  min-height: 66px;
  border-radius: var(--rayon-champ);
  background: var(--fond-doux);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  font-size: 13px;
  font-weight: 500;
}
.day strong {
  font-size: 19px;
  font-weight: 600;
  line-height: 1;
}
.day[aria-pressed='true'] {
  background: var(--action);
  color: var(--action-texte);
}
.filling {
  width: 28px;
  height: 4px;
  margin-top: 3px;
  border-radius: 2px;
  background: var(--contour);
  overflow: hidden;
}
.filling > span {
  display: block;
  height: 4px;
  background: var(--sport-accent);
}
.day[aria-pressed='true'] .filling {
  background: var(--orange-doux);
}
.day[aria-pressed='true'] .filling > span {
  background: var(--action-texte);
}
.list-row {
  min-height: 74px;
}
.side {
  flex: none;
  font-size: 15px;
  font-weight: 600;
}
.todo {
  text-decoration: underline;
  text-underline-offset: 3px;
}
</style>

import type { Meal } from '@forme/shared'
import { computed, ref } from 'vue'
import { deleteRecord, findRecord, listOf, saveRecord } from '@/data/records'
import { startOfWeek, weekDates, type IsoDate } from '@/domain/dates'
import { formatKcal } from '@/domain/format'
import {
  draftTotals,
  EXAMPLE_USUALS,
  favoriteUsual,
  requiredMeals,
  SLOTS,
  sumTotals,
  usualToDraft,
  type MealDraft,
  type Totals,
} from '@/domain/nutrition'
import { needs, profile } from './useProfile'
import { today } from './useToday'

export const meals = listOf('meal')
export const plannedMeals = listOf('plannedMeal')
export const usuals = listOf('usual')
export const slips = listOf('slip')

const mealId = (date: IsoDate, slot: number) => `${date}:${slot}`
const newId = () => crypto.randomUUID()

const indexById = <T extends { id: string }>(list: T[]) =>
  new Map(list.map((item) => [item.id, item]))
const mealIndex = computed(() => indexById(meals.value))
const planIndex = computed(() => indexById(plannedMeals.value))

export const loggedMeal = (date: IsoDate, slot: number): Meal | null =>
  mealIndex.value.get(mealId(date, slot)) ?? null
export const plannedMeal = (date: IsoDate, slot: number): Meal | null =>
  planIndex.value.get(mealId(date, slot)) ?? null

export const usualsOf = (slot: number) =>
  usuals.value
    .filter((usual) => usual.slot === slot)
    .sort((a, b) => a.createdAt - b.createdAt)

export const favorites = computed(() =>
  SLOTS.map((_, slot) =>
    favoriteUsual(
      usualsOf(slot),
      meals.value.filter((meal) => meal.slot === slot),
    ),
  ),
)

/** Ce qu'un geste sur l'accueil va noter : le repas prévu, sinon l'habituel. */
export function proposedMeal(slot: number): MealDraft | null {
  const planned = plannedMeal(today.value, slot)
  if (planned) return planned
  const favorite = favorites.value[slot]
  return favorite ? usualToDraft(favorite) : null
}

const slipKcalOn = (dates: IsoDate[]) =>
  slips.value
    .filter((slip) => dates.includes(slip.date))
    .reduce((sum, slip) => sum + slip.kcal, 0)

export const todayTotals = computed<Totals>(() =>
  sumTotals([
    ...SLOTS.map((_, slot) => loggedMeal(today.value, slot) ?? { kcal: 0, protein: 0 }),
    { kcal: slipKcalOn([today.value]), protein: 0 },
  ]),
)

const mealCount = (date: IsoDate) =>
  SLOTS.filter((_, slot) => loggedMeal(date, slot) !== null).length
export const missingMeals = (date: IsoDate) =>
  Math.max(0, requiredMeals(date, profile.value.isWeekendLight) - mealCount(date))
export const isDayCounted = (date: IsoDate) => missingMeals(date) === 0

const currentWeek = computed(() => weekDates(startOfWeek(today.value)))
export const countedDays = computed(() => currentWeek.value.filter(isDayCounted).length)
export const missingDays = computed(() =>
  Math.max(0, profile.value.targetDays - countedDays.value),
)
export const challenge = computed(() => {
  const goal = `ton ${profile.value.targetDays} sur 7`
  if (!missingDays.value) return `T${goal.slice(1)} est fait`
  return `Plus que ${missingDays.value} ${missingDays.value > 1 ? 'jours' : 'jour'} pour ${goal}`
})

export const slipsThisWeek = computed(() =>
  slips.value
    .filter((slip) => currentWeek.value.includes(slip.date))
    .sort((a, b) => b.createdAt - a.createdAt),
)
/** Déficit prévu de la semaine avant les écarts. null sans objectif de perte. */
export const baseDeficit = computed(() => {
  const deficit = needs.value?.weeklyDeficit ?? 0
  return deficit > 0 ? deficit : null
})
/** Peut être négatif si les écarts dépassent le déficit. */
export const plannedDeficit = computed(() =>
  baseDeficit.value === null ? null : baseDeficit.value - slipKcalOn(currentWeek.value),
)

/** Dernière saisie, pour l'annoncer sur l'accueil et pouvoir l'annuler. */
export const lastEntry = ref<{ message: string; undo: () => Promise<void> } | null>(null)

export async function undoLastEntry(): Promise<void> {
  const entry = lastEntry.value
  lastEntry.value = null
  await entry?.undo()
}

export async function logMeal(date: IsoDate, slot: number, draft: MealDraft): Promise<void> {
  const id = mealId(date, slot)
  const previous = findRecord('meal', id)
  await saveRecord('meal', id, { ...draft, date, slot, ...draftTotals(slot, draft) })
  const missing = missingMeals(date)
  const status = missing
    ? `Encore ${missing} repas et ${date === today.value ? 'ta' : 'cette'} journée compte`
    : challenge.value
  lastEntry.value = {
    message: `${SLOTS[slot]!.label} ${SLOTS[slot]!.noted}. ${status}`,
    undo: () => (previous ? saveRecord('meal', id, previous) : deleteRecord('meal', id)),
  }
}

export async function removeMeal(date: IsoDate, slot: number): Promise<void> {
  const id = mealId(date, slot)
  const previous = findRecord('meal', id)
  if (!previous) return
  await deleteRecord('meal', id)
  lastEntry.value = {
    message: `${SLOTS[slot]!.label} retiré${slot === 2 ? 'e' : ''}`,
    undo: () => saveRecord('meal', id, previous),
  }
}

export const planMeal = (date: IsoDate, slot: number, draft: MealDraft) =>
  saveRecord('plannedMeal', mealId(date, slot), {
    ...draft,
    date,
    slot,
    ...draftTotals(slot, draft),
  })
export const unplanMeal = (date: IsoDate, slot: number) =>
  deleteRecord('plannedMeal', mealId(date, slot))

export async function addUsual(slot: number, name: string, totals: Totals): Promise<string> {
  const id = newId()
  await saveRecord('usual', id, { slot, name, ...totals, createdAt: Date.now() })
  return id
}
export const removeUsual = (id: string) => deleteRecord('usual', id)
export async function addExampleUsuals(slot: number): Promise<void> {
  const createdAt = Date.now()
  for (const [index, example] of EXAMPLE_USUALS[slot]!.entries()) {
    await saveRecord('usual', newId(), { slot, ...example, createdAt: createdAt + index })
  }
}

export async function logSlip(type: string, amount: string, kcal: number): Promise<void> {
  const id = newId()
  await saveRecord('slip', id, { date: today.value, type, amount, kcal, createdAt: Date.now() })
  const deficit = plannedDeficit.value
  lastEntry.value = {
    message:
      deficit === null
        ? 'C’est noté'
        : `C’est noté. Ton déficit de la semaine passe à ${formatKcal(Math.max(0, deficit))}`,
    undo: () => deleteRecord('slip', id),
  }
}
export const removeSlip = (id: string) => deleteRecord('slip', id)

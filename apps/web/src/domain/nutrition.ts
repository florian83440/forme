import slipsJson from '@root/donnees/ecarts.json'
import mealsJson from '@root/donnees/repas-habituels.json'
import type { Meal, Usual } from '@forme/shared'
import { isWeekend, type IsoDate } from './dates'
import { parseMealText } from './foodParser'
import { joinNames } from './format'

export interface Totals {
  kcal: number
  protein: number
}

export const SLOTS = [
  { label: 'Petit-déjeuner', short: 'Petit-déj', withArticle: 'le petit-déjeuner', to: 'au petit-déjeuner', noted: 'noté' },
  { label: 'Déjeuner', short: 'Déjeuner', withArticle: 'le déjeuner', to: 'au déjeuner', noted: 'noté' },
  { label: 'Collation', short: 'Collation', withArticle: 'la collation', to: 'à la collation', noted: 'notée' },
  { label: 'Dîner', short: 'Dîner', withArticle: 'le dîner', to: 'au dîner', noted: 'noté' },
] as const
export const SNACK_SLOT = 2

export const ESTIMATES = mealsJson.map((slot) =>
  slot.estimations.map(({ taille, kcal, proteines }) => ({
    label: taille,
    kcal,
    protein: proteines,
  })),
)
export const EXAMPLE_USUALS = mealsJson.map((slot) =>
  slot.habituels.map(({ nom, kcal, proteines }) => ({ name: nom, kcal, protein: proteines })),
)

export const SLIP_TYPES = slipsJson.types.map(({ nom, kcal }) => ({ name: nom, kcal }))
export const SLIP_AMOUNTS = slipsJson.quantites.map(({ nom, facteur }) => ({
  name: nom,
  factor: facteur,
}))
const SLIP_ROUNDING_KCAL = 10

export const slipKcal = (typeKcal: number, factor: number) =>
  Math.round((typeKcal * factor) / SLIP_ROUNDING_KCAL) * SLIP_ROUNDING_KCAL

export const MEALS_FOR_COUNTED_DAY = 3
export const MEALS_FOR_LIGHT_WEEKEND_DAY = 2

/** Mode léger : deux repas notés suffisent le samedi et le dimanche. */
export const requiredMeals = (date: IsoDate, isWeekendLight: boolean) =>
  isWeekendLight && isWeekend(date) ? MEALS_FOR_LIGHT_WEEKEND_DAY : MEALS_FOR_COUNTED_DAY

export type MealDraft = Pick<Meal, 'items' | 'text' | 'cookedChoices' | 'estimate'>

export const emptyDraft = (): MealDraft => ({
  items: [],
  text: '',
  cookedChoices: {},
  estimate: null,
})

export const usualToDraft = (usual: Usual & { id: string }): MealDraft => ({
  ...emptyDraft(),
  items: [{ usualId: usual.id, name: usual.name, kcal: usual.kcal, protein: usual.protein }],
})

export const sumTotals = (parts: Totals[]): Totals =>
  parts.reduce(
    (sum, part) => ({ kcal: sum.kcal + part.kcal, protein: sum.protein + part.protein }),
    { kcal: 0, protein: 0 },
  )

export function draftTotals(slot: number, draft: MealDraft): Totals {
  if (draft.estimate !== null) {
    const { kcal, protein } = ESTIMATES[slot]![draft.estimate]!
    return { kcal, protein }
  }
  return sumTotals([...draft.items, ...parseMealText(draft.text, draft.cookedChoices)])
}

export const isDraftEmpty = (draft: MealDraft) =>
  draft.estimate === null &&
  !draft.items.length &&
  !parseMealText(draft.text).some((line) => line.name)

export function describeMeal(slot: number, meal: MealDraft): string {
  if (meal.estimate !== null) {
    return `Repas ${ESTIMATES[slot]![meal.estimate]!.label.toLowerCase()}`
  }
  const typed = parseMealText(meal.text, meal.cookedChoices)
    .filter((line) => line.name)
    .map((line) => `${line.name} ${line.grams} g`)
  return joinNames([...meal.items.map((item) => item.name), ...typed])
}

const FAVORITE_WINDOW = 20

/** L'habituel à proposer : le plus noté récemment pour ce moment, sinon le premier créé. */
export function favoriteUsual<T extends Usual & { id: string }>(
  usuals: T[],
  recentMeals: Meal[],
): T | null {
  const counts = new Map<string, number>()
  const latest = [...recentMeals].sort((a, b) => b.date.localeCompare(a.date))
  for (const meal of latest.slice(0, FAVORITE_WINDOW)) {
    for (const item of meal.items) counts.set(item.usualId, (counts.get(item.usualId) ?? 0) + 1)
  }
  const ranked = [...usuals].sort(
    (a, b) =>
      (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0) || a.createdAt - b.createdAt,
  )
  return ranked[0] ?? null
}

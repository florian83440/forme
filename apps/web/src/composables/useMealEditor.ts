import { computed, ref } from 'vue'
import type { IsoDate } from '@/domain/dates'
import { emptyDraft, SLOTS, type MealDraft } from '@/domain/nutrition'
import { router } from '@/router'
import { loggedMeal, plannedMeal } from './useNutrition'
import { today } from './useToday'

export type EditorMode = 'meal' | 'plan' | 'slip'

/** État du panneau « Noter », partagé entre l'accueil, le scan et la navigation. */
export const editorMode = ref<EditorMode>('meal')
export const editorSlot = ref(0)
export const editorDate = ref<IsoDate>(today.value)
/** Vrai quand on prépare un repas à venir, faux quand on note un repas mangé. */
export const isPlanning = ref(false)
export const editorDraft = ref<MealDraft>(emptyDraft())
/** Jour affiché dans l'onglet Planifier. */
export const planDate = ref<IsoDate>(today.value)

const copyDraft = ({ items, text, cookedChoices, estimate }: MealDraft): MealDraft => ({
  items: [...items],
  text,
  cookedChoices: { ...cookedChoices },
  estimate,
})

export const existingMeal = computed(() =>
  isPlanning.value
    ? plannedMeal(editorDate.value, editorSlot.value)
    : loggedMeal(editorDate.value, editorSlot.value),
)

export const nextFreeSlot = (date: IsoDate): number | null => {
  const slot = SLOTS.findIndex((_, index) => !loggedMeal(date, index))
  return slot < 0 ? null : slot
}

function load(slot: number, date: IsoDate, planning: boolean): void {
  editorSlot.value = slot
  editorDate.value = date
  isPlanning.value = planning
  const source = planning
    ? plannedMeal(date, slot)
    : (loggedMeal(date, slot) ?? plannedMeal(date, slot))
  editorDraft.value = source ? copyDraft(source) : emptyDraft()
}

/** Prépare le panneau pour un repas, sans changer d'écran. Par défaut, le prochain à noter. */
export function prepareMeal(slot?: number, date: IsoDate = today.value): void {
  editorMode.value = 'meal'
  load(slot ?? nextFreeSlot(date) ?? SLOTS.length - 1, date, false)
}

export function openMealEditor(slot?: number, date?: IsoDate): void {
  prepareMeal(slot, date)
  void router.push('/noter')
}

export function openPlannedMeal(slot: number, date: IsoDate): void {
  editorMode.value = 'plan'
  load(slot, date, true)
}

export function openMode(mode: EditorMode): void {
  if (mode === 'meal') prepareMeal()
  else {
    editorMode.value = mode
    isPlanning.value = false
  }
  void router.push('/noter')
}

export const closePlannedMeal = () => {
  isPlanning.value = false
}

export const selectSlot = (slot: number) => load(slot, editorDate.value, isPlanning.value)

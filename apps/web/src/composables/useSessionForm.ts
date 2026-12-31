import type { Session } from '@forme/shared'
import { computed, reactive } from 'vue'
import type { IsoDate } from '@/domain/dates'
import { parsePositive, toFieldText } from '@/domain/format'
import { parseSessionText } from '@/domain/sports'
import { router } from '@/router'
import { activeSports, findSport } from './useSports'
import { removeSession, saveSession, type SavedSession } from './useTraining'
import { today } from './useToday'

interface SessionForm {
  id: string | null
  /** Séance d'origine, pour garder ses exercices et son heure de création. */
  original: Session | null
  date: IsoDate
  /** Vide tant que rien n'est choisi : le premier sport de la liste est proposé. */
  sport: string
  minutes: string
  km: string
  effort: number
  text: string
}

const DEFAULT_EFFORT = 6
const MAX_MINUTES = 1440
const MAX_KM = 1000

const blank = (date: IsoDate): SessionForm => ({
  id: null,
  original: null,
  date,
  sport: '',
  minutes: '',
  km: '',
  effort: DEFAULT_EFFORT,
  text: '',
})

export const sessionForm = reactive<SessionForm>(blank(today.value))

export const formSport = computed(() =>
  findSport(sessionForm.sport || (activeSports.value[0]?.id ?? '')),
)
export const formMinutes = computed(() =>
  Math.min(MAX_MINUTES, Math.round(parsePositive(sessionForm.minutes))),
)
export const formKm = computed(() =>
  formSport.value.hasDistance ? Math.min(MAX_KM, parsePositive(sessionForm.km)) : 0,
)
export const isFormAhead = computed(() => sessionForm.date > today.value)

export function resetSessionForm(date: IsoDate = today.value): void {
  Object.assign(sessionForm, blank(date))
}

export function openSessionForm(target: SavedSession | IsoDate = today.value): void {
  if (typeof target === 'string') resetSessionForm(target)
  else {
    const { id, ...original } = target
    Object.assign(sessionForm, {
      id,
      original,
      date: original.date,
      sport: original.sport,
      minutes: String(original.minutes),
      km: toFieldText(original.km),
      effort: original.effort,
      text: '',
    })
  }
  void router.push('/sport/ajouter')
}

export function writeSessionText(text: string): void {
  Object.assign(sessionForm, { ...parseSessionText(text, activeSports.value), text })
}

/** Renvoie l'id de la séance, ou null si le formulaire est incomplet. */
export async function submitSessionForm(): Promise<string | null> {
  const sport = formSport.value.id
  if (!formMinutes.value || !sport) return null
  const { id, original, date, effort } = sessionForm
  return saveSession(
    {
      date,
      sport,
      effort,
      minutes: formMinutes.value,
      km: formKm.value,
      isDone: !isFormAhead.value,
      exercises: sport === 'gym' ? (original?.exercises ?? []) : [],
      startedAt: original?.startedAt ?? null,
      createdAt: original?.createdAt ?? Date.now(),
    },
    id ?? undefined,
  )
}

export async function dropSession(): Promise<void> {
  if (sessionForm.id) await removeSession(sessionForm.id)
}

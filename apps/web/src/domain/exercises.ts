import exercisesJson from '@root/donnees/exercices.json'
import type { Exercise, Session, ZoneId } from '@forme/shared'
import { normalizeText } from './format'
import { ZONE_NAMES } from './zones'

export type ExerciseUnit = 'reps' | 's' | 'min'
export type ZoneWeights = Partial<Record<ZoneId, number>>

export interface LibraryExercise {
  name: string
  startDrawing: string | null
  endDrawing: string
  defaultReps: number
  defaultLoadKg: number
  unit: ExerciseUnit
  zones: ZoneWeights
  tip: string
}

interface RawExercise {
  nom: string
  dessinDepart?: string
  dessinFin?: string
  dessin?: string
  valeurParDefaut: number
  unite: ExerciseUnit
  poidsParDefaut: number
  zones: ZoneWeights
  conseil: string
}

export const LIBRARY: LibraryExercise[] = (exercisesJson as RawExercise[]).map((raw) => ({
  name: raw.nom,
  // Une seule position pour la planche et le sac.
  startDrawing: raw.dessinDepart && raw.dessinDepart !== raw.dessinFin ? raw.dessinDepart : null,
  endDrawing: raw.dessinFin ?? raw.dessin!,
  defaultReps: raw.valeurParDefaut,
  defaultLoadKg: raw.poidsParDefaut,
  unit: raw.unite,
  zones: raw.zones,
  tip: raw.conseil,
}))

const libraryByName = new Map(LIBRARY.map((exercise) => [exercise.name, exercise]))
export const findInLibrary = (name: string) => libraryByName.get(name) ?? null

const DEFAULT_REPS = 10
const DEFAULT_SET_COUNT = 3
const LOAD_STEP_KG = 2.5
const MAX_LOAD_KG = 1000
const REPS_STEPS: Record<ExerciseUnit, number> = { reps: 1, min: 1, s: 5 }
const MAX_REPS = 3600
export const MAX_SETS = 50
const MINUTES_PER_SET = 4
const MIN_MEASURED_MINUTES = 5
const MAX_MEASURED_MINUTES = 240

export const countDoneSets = (exercise: Exercise) => exercise.sets.filter(Boolean).length
export const unitOf = (exercise: Exercise): ExerciseUnit =>
  findInLibrary(exercise.name)?.unit ?? 'reps'
export const zonesOf = (exercise: Exercise): ZoneWeights =>
  findInLibrary(exercise.name)?.zones ?? (exercise.zone ? { [exercise.zone]: 1 } : {})

export const makeSets = (count: number, isDone: boolean) => Array<boolean>(count).fill(isDone)
/** Mêmes exercices, avec toutes les séries faites ou toutes à faire. */
export const withAllSets = (exercises: Exercise[], isDone: boolean): Exercise[] =>
  exercises.map((exercise) => ({ ...exercise, sets: makeSets(exercise.sets.length, isDone) }))

/** Exercices d'une séance notée après coup : ceux déjà cochés, sinon tout ce qui était prévu. */
export function completeExercises(exercises: Exercise[]): Exercise[] {
  const started = exercises.filter((exercise) => countDoneSets(exercise))
  return started.length ? started : withAllSets(exercises, true)
}

export const stepLoad = ({ loadKg }: Exercise, direction: 1 | -1) =>
  Math.min(MAX_LOAD_KG, Math.max(0, loadKg + direction * LOAD_STEP_KG))
export function stepReps(exercise: Exercise, direction: 1 | -1): number {
  const step = REPS_STEPS[unitOf(exercise)]
  return Math.min(MAX_REPS, Math.max(step, exercise.reps + direction * step))
}

/** Reprend le poids et les répétitions de la dernière fois, sinon les valeurs de départ. */
export function startExercise(
  name: string,
  zone: ZoneId | null,
  previous: Exercise | null,
): Exercise {
  const known = findInLibrary(name)
  return {
    name,
    zone,
    reps: previous?.reps ?? known?.defaultReps ?? DEFAULT_REPS,
    loadKg: previous?.loadKg ?? known?.defaultLoadKg ?? 0,
    sets: makeSets(previous?.sets.length || DEFAULT_SET_COUNT, false),
  }
}

export const liftedKg = (exercises: Exercise[]) =>
  exercises
    .filter((exercise) => unitOf(exercise) === 'reps')
    .reduce((sum, item) => sum + countDoneSets(item) * item.reps * item.loadKg, 0)

/**
 * Durée réelle depuis la première série. Si elle n'a pas de sens (séries cochées après
 * coup, séance oubliée), on compte 4 minutes par série.
 */
export function measureMinutes(exercises: Exercise[], startedAt: number | null, now: number) {
  const measured = startedAt ? Math.round((now - startedAt) / 60_000) : 0
  if (measured >= MIN_MEASURED_MINUTES && measured <= MAX_MEASURED_MINUTES) return measured
  const setCount = exercises.reduce((sum, exercise) => sum + countDoneSets(exercise), 0)
  return Math.max(1, setCount * MINUTES_PER_SET)
}

/** Exercices créés à la main dans les séances et les séances types, pour les retrouver dans la liste. */
export function customExercises(
  sessions: Pick<Session, 'exercises'>[],
): { name: string; zone: ZoneId }[] {
  const found = new Map<string, { name: string; zone: ZoneId }>()
  for (const { exercises } of sessions) {
    for (const { name, zone } of exercises) {
      if (zone && !libraryByName.has(name)) found.set(normalizeText(name), { name, zone })
    }
  }
  return [...found.values()]
}

const isMainZone = (zones: ZoneWeights, zone: ZoneId) => (zones[zone] ?? 0) > 1

/** Cherche par nom d'exercice ou par muscle travaillé en priorité. */
export function matchesExercise(name: string, zones: ZoneWeights, query: string): boolean {
  const wanted = normalizeText(query)
  if (!wanted || normalizeText(name).includes(wanted)) return true
  const zoneIds = Object.keys(zones) as ZoneId[]
  if (
    zoneIds.some(
      (zone) =>
        (isMainZone(zones, zone) || zoneIds.length === 1) &&
        normalizeText(ZONE_NAMES[zone]).includes(wanted),
    )
  ) {
    return true
  }
  return /bicep|tricep/.test(wanted) && isMainZone(zones, 'arm') && !zones.bac
}

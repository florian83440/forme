import exercisesJson from '@root/donnees/exercices.json'
import {
  MAX_LOAD_KG,
  MAX_REPS,
  MAX_SETS,
  type Exercise,
  type ExerciseSet,
  type Session,
  type ZoneId,
} from '@forme/shared'
import { formatDecimal, formatKg, normalizeText } from './format'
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
export { MAX_LOAD_KG, MAX_REPS, MAX_SETS }
export const findInLibrary = (name: string) => libraryByName.get(name) ?? null

const DEFAULT_REPS = 10
const DEFAULT_SET_COUNT = 3
const LOAD_STEP_KG = 2.5
const REPS_STEPS: Record<ExerciseUnit, number> = { reps: 1, min: 1, s: 5 }
const MINUTES_PER_SET = 4
const MIN_MEASURED_MINUTES = 5
const MAX_MEASURED_MINUTES = 240

export const countDoneSets = (exercise: Exercise) => exercise.sets.filter(({ isDone }) => isDone).length
export const unitOf = (exercise: Exercise): ExerciseUnit =>
  findInLibrary(exercise.name)?.unit ?? 'reps'
export const zonesOf = (exercise: Exercise): ZoneWeights =>
  findInLibrary(exercise.name)?.zones ?? (exercise.zone ? { [exercise.zone]: 1 } : {})

const setAll = (sets: ExerciseSet[], isDone: boolean) => sets.map((set) => ({ ...set, isDone }))
/** Mêmes exercices, avec toutes les séries faites ou toutes à faire. */
export const withAllSets = (exercises: Exercise[], isDone: boolean): Exercise[] =>
  exercises.map((exercise) => ({ ...exercise, sets: setAll(exercise.sets, isDone) }))

/** Exercices d'une séance notée après coup : les séries cochées, sinon tout ce qui était prévu. */
export function completeExercises(exercises: Exercise[]): Exercise[] {
  const started = exercises.filter((exercise) => countDoneSets(exercise))
  if (!started.length) return withAllSets(exercises, true)
  return started.map((exercise) => ({
    ...exercise,
    sets: exercise.sets.filter(({ isDone }) => isDone),
  }))
}

function firstSet(name: string): ExerciseSet {
  const known = findInLibrary(name)
  return {
    reps: known?.defaultReps ?? DEFAULT_REPS,
    loadKg: known?.defaultLoadKg ?? 0,
    isDone: false,
  }
}

/** La nouvelle série copie la dernière. */
export function addSet(exercise: Exercise, changes: Partial<ExerciseSet> = {}): Exercise {
  const last = exercise.sets.at(-1) ?? firstSet(exercise.name)
  return { ...exercise, sets: [...exercise.sets, { ...last, ...changes }] }
}

export const changeSet = (
  exercise: Exercise,
  position: number,
  changes: Partial<ExerciseSet>,
): Exercise => ({
  ...exercise,
  sets: exercise.sets.map((set, index) => (index === position ? { ...set, ...changes } : set)),
})

/** Séries touchées par un réglage groupé : celles qui restent à faire, ou toutes à la fin. */
export function adjustableSets({ sets }: Exercise): ExerciseSet[] {
  const remaining = sets.filter(({ isDone }) => !isDone)
  return remaining.length ? remaining : sets
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** Monte ou baisse ensemble les séries réglables : les écarts entre elles restent. */
export function stepSets(
  exercise: Exercise,
  field: 'reps' | 'loadKg',
  direction: 1 | -1,
): Exercise {
  const adjustable = adjustableSets(exercise)
  const step = direction * (field === 'reps' ? REPS_STEPS[unitOf(exercise)] : LOAD_STEP_KG)
  const [min, max] = field === 'reps' ? [1, MAX_REPS] : [0, MAX_LOAD_KG]
  return {
    ...exercise,
    sets: exercise.sets.map((set) =>
      adjustable.includes(set) ? { ...set, [field]: clamp(set[field] + step, min, max) } : set,
    ),
  }
}

/** « 60 kg », ou « 60–80 kg » si les séries diffèrent. */
export function loadRange(sets: ExerciseSet[]): string {
  const loads = sets.map(({ loadKg }) => loadKg)
  const lowest = loads.length ? Math.min(...loads) : 0
  const highest = Math.max(lowest, ...loads)
  const start = lowest === highest ? '' : `${formatDecimal(lowest, 2)}–`
  return start + formatKg(highest, 2)
}
/** « 8 reps », ou « 6–10 reps » si les séries diffèrent. */
export function repsRange(exercise: Exercise, sets: ExerciseSet[]): string {
  const counts = [...new Set(sets.map(({ reps }) => reps))].sort((a, b) => a - b)
  const range = counts.length > 1 ? `${counts[0]}–${counts.at(-1)}` : (counts[0] ?? 0)
  return `${range} ${unitOf(exercise)}`
}

/** Charge de la série faite la plus lourde. */
export const topLoadKg = ({ sets }: Exercise) =>
  Math.max(0, ...sets.filter(({ isDone }) => isDone).map(({ loadKg }) => loadKg))

/** Reprend les séries de la dernière fois, sinon les valeurs de départ. */
export const startExercise = (
  name: string,
  zone: ZoneId | null,
  previous: Exercise | null,
): Exercise => ({
  name,
  zone,
  sets: previous?.sets.length
    ? setAll(previous.sets, false)
    : Array.from({ length: DEFAULT_SET_COUNT }, () => firstSet(name)),
})

export const liftedKg = (exercises: Exercise[]) =>
  exercises
    .filter((exercise) => unitOf(exercise) === 'reps')
    .flatMap(({ sets }) => sets)
    .reduce((sum, { isDone, reps, loadKg }) => sum + (isDone ? reps * loadKg : 0), 0)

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

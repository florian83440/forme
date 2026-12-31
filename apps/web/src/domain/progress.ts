import type { Session, WeighIn } from '@forme/shared'
import type { IsoDate } from './dates'
import { countDoneSets, unitOf } from './exercises'

export type ProgressMetric = 'load' | 'sets'

export interface ProgressPoint {
  date: IsoDate
  value: number
}

export interface ExerciseProgress {
  name: string
  points: ProgressPoint[]
  /** Écart entre la première et la dernière séance affichées. */
  gain: number
  isRecord: boolean
}

const SHOWN_SESSIONS = 5
const MIN_RUN_KM = 2
const WEIGHT_TREND_FACTOR = 0.25

const byDate = <T extends { date: IsoDate }>(a: T, b: T) => a.date.localeCompare(b.date)

const detailedSessions = (sessions: Session[]) =>
  sessions.filter((session) => session.isDone && session.exercises.length > 0).sort(byDate)

/** Progression de chaque exercice sur ses dernières séances, du plus récent au plus ancien. */
export function exerciseProgress(sessions: Session[], metric: ProgressMetric): ExerciseProgress[] {
  const history = new Map<string, ProgressPoint[]>()
  for (const { date, exercises } of detailedSessions(sessions)) {
    for (const exercise of exercises) {
      const hasLoad = unitOf(exercise) === 'reps' && exercise.loadKg > 0
      if (!countDoneSets(exercise) || (metric === 'load' && !hasLoad)) continue
      const value = metric === 'load' ? exercise.loadKg : countDoneSets(exercise)
      history.set(exercise.name, [...(history.get(exercise.name) ?? []), { date, value }])
    }
  }
  return [...history]
    .map(([name, all]) => {
      const points = all.slice(-SHOWN_SESSIONS)
      const last = points[points.length - 1]!
      const gain = last.value - points[0]!.value
      const best = Math.max(...all.map(({ value }) => value))
      return { name, points, gain, isRecord: gain > 0 && last.value === best }
    })
    .sort((a, b) => b.points[b.points.length - 1]!.date.localeCompare(a.points[a.points.length - 1]!.date))
}

export function lastExercise(sessions: Session[], name: string) {
  for (const { exercises } of detailedSessions(sessions).reverse()) {
    const found = exercises.find((exercise) => exercise.name === name)
    if (found) return found
  }
  return null
}

export const lastDetailedSession = (sessions: Session[]) =>
  detailedSessions(sessions).at(-1) ?? null

/** Écart d'allure entre la première et la dernière course, ramené à 5 km, en secondes. */
export function fiveKmChange(sessions: Session[]): number | null {
  const runs = sessions
    .filter(({ sport, isDone, km }) => sport === 'run' && isDone && km >= MIN_RUN_KM)
    .sort(byDate)
  if (runs.length < 2) return null
  const secondsForFiveKm = (run: Session) => (run.minutes / run.km) * 5 * 60
  return Math.round(secondsForFiveKm(runs.at(-1)!) - secondsForFiveKm(runs[0]!))
}

/** L'exercice chargé le plus souvent travaillé, avec son gain depuis le début. */
export function mainLiftChange(sessions: Session[]): { name: string; gainKg: number } | null {
  const loads = new Map<string, number[]>()
  for (const { exercises } of detailedSessions(sessions)) {
    for (const exercise of exercises) {
      if (unitOf(exercise) !== 'reps' || !exercise.loadKg || !countDoneSets(exercise)) continue
      loads.set(exercise.name, [...(loads.get(exercise.name) ?? []), exercise.loadKg])
    }
  }
  const [main] = [...loads].sort((a, b) => b[1].length - a[1].length)
  if (!main || main[1].length < 2) return null
  return { name: main[0], gainKg: main[1].at(-1)! - main[1][0]! }
}

/** Tendance du poids : moyenne lissée, pour ne pas réagir aux variations d'un jour. */
export function weightTrend(weighIns: WeighIn[]): (WeighIn & { trendKg: number })[] {
  let trendKg: number | null = null
  return [...weighIns].sort(byDate).map((weighIn) => {
    trendKg =
      trendKg === null ? weighIn.kg : trendKg + (weighIn.kg - trendKg) * WEIGHT_TREND_FACTOR
    return { ...weighIn, trendKg }
  })
}

/** Chemin parcouru vers le poids visé, en pourcentage. */
export function weightProgress(
  startKg: number | null,
  currentKg: number | null,
  goalKg: number | null,
): number {
  if (!startKg || !currentKg || !goalKg) return 0
  if (currentKg === goalKg) return 100
  const total = goalKg - startKg
  // Objectif déjà dépassé, ou changé de sens depuis le départ.
  if (!total) return 0
  return Math.max(0, Math.min(100, ((currentKg - startKg) / total) * 100))
}

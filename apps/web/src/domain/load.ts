import type { Session } from '@forme/shared'
import { addDays, daysBetween, type IsoDate } from './dates'
import type { FatigueLevel } from './zones'

const FITNESS_DAYS = 42
const FATIGUE_DAYS = 7
/** Durée de la moyenne qui sert de point de départ à la courbe. */
const SEED_DAYS = 14
export const RELIABLE_AFTER_DAYS = 42

export const sessionLoad = (session: Pick<Session, 'minutes' | 'effort'>) =>
  session.minutes * session.effort

export const totalLoad = (sessions: Session[]) =>
  sessions.reduce((sum, session) => sum + sessionLoad(session), 0)

export interface FitnessPoint {
  fitness: number
  fatigue: number
}

/** Moyennes exponentielles de la charge quotidienne, sur 42 et 7 jours. */
export function fitnessCurve(dailyLoads: number[], seed: number): FitnessPoint[] {
  let fitness = seed
  let fatigue = seed
  return dailyLoads.map((load) => {
    fitness += (load - fitness) / FITNESS_DAYS
    fatigue += (load - fatigue) / FATIGUE_DAYS
    return { fitness, fatigue }
  })
}

export function formLevel({ fitness, fatigue }: FitnessPoint): FatigueLevel {
  if (!fitness) return 0
  const ratio = fatigue / fitness
  if (ratio > 1.25) return 3
  if (ratio > 1.08) return 2
  return ratio > 0.85 ? 1 : 0
}

/**
 * Courbe jour par jour entre deux dates. Le calcul part de la première séance connue.
 * Partir de zéro afficherait une fatigue haute pendant des semaines : on part donc de la
 * charge moyenne des premiers jours.
 */
export function fitnessBetween(
  sessions: Session[],
  from: IsoDate,
  to: IsoDate,
  today: IsoDate,
): FitnessPoint[] {
  const length = daysBetween(from, to) + 1
  const first = sessions.reduce<IsoDate | null>(
    (earliest, { date }) => (!earliest || date < earliest ? date : earliest),
    null,
  )
  if (!first || first > to) return Array.from({ length }, () => ({ fitness: 0, fatigue: 0 }))

  const loads = Array<number>(daysBetween(first, to) + 1).fill(0)
  for (const session of sessions) {
    const index = daysBetween(first, session.date)
    if (index < loads.length) loads[index]! += sessionLoad(session)
  }
  const knownDays = Math.max(1, Math.min(SEED_DAYS, daysBetween(first, today) + 1, loads.length))
  const seed = loads.slice(0, knownDays).reduce((sum, load) => sum + load, 0) / knownDays
  const curve = fitnessCurve(loads, seed)
  return Array.from(
    { length },
    (_, index) => curve[daysBetween(first, addDays(from, index))] ?? { fitness: 0, fatigue: 0 },
  )
}

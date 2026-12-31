import type { Exercise, Session } from '@forme/shared'
import { countDoneSets } from './exercises'
import { formatDecimal, formatDuration, plural } from './format'

/** « 5 exercices, 15 séries » */
export function describeExercises(exercises: Exercise[]): string {
  if (!exercises.length) return 'Aucun exercice'
  const setCount = exercises.reduce((sum, exercise) => sum + exercise.sets.length, 0)
  return `${plural(exercises.length, 'exercice')}, ${plural(setCount, 'série')}`
}

/** « 6 km en 32 min », « 14 séries », « 1 h 30 » */
export function describeSession(session: Session): string {
  const sets = session.exercises.reduce((sum, exercise) => sum + countDoneSets(exercise), 0)
  if (session.isDone && sets) return plural(sets, 'série')
  const distance = session.km ? `${formatDecimal(session.km, 2)} km en ` : ''
  return distance + formatDuration(session.minutes)
}

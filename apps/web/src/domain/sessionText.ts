import type { Session } from '@forme/shared'
import { countDoneSets } from './exercises'
import { formatDecimal, formatDuration, plural } from './format'

/** « 6 km en 32 min », « 14 séries », « 1 h 30 » */
export function describeSession(session: Session): string {
  const sets = session.exercises.reduce((sum, exercise) => sum + countDoneSets(exercise), 0)
  if (session.isDone && sets) return plural(sets, 'série')
  const distance = session.km ? `${formatDecimal(session.km, 2)} km en ` : ''
  return distance + formatDuration(session.minutes)
}

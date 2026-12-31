import sportJson from '@root/donnees/zones-et-sports.json'
import type { SportId } from '@forme/shared'
import { formatDecimal, normalizeText } from './format'

interface Sport {
  id: SportId
  /** Nom complet, comme dans zones-et-sports.json. */
  name: string
  short: string
  hasDistance: boolean
  pattern: RegExp
}

export const SPORTS: readonly Sport[] = [
  { id: 'gym', name: 'Salle + sac', short: 'Salle', hasDistance: false, pattern: /salle|muscu|\bsac\b/ },
  { id: 'combat', name: 'Karaté + boxe', short: 'Karaté', hasDistance: false, pattern: /karat|boxe/ },
  { id: 'run', name: 'Course à pied', short: 'Course', hasDistance: true, pattern: /cour|footing|jogging|run/ },
  { id: 'ride', name: 'Vélo', short: 'Vélo', hasDistance: true, pattern: /velo|cycl/ },
]

export const sportOf = (id: SportId) => SPORTS.find((sport) => sport.id === id)!

export const EFFORTS = sportJson.ressentis.map(({ nom, rpe }) => ({ label: nom, value: rpe }))
const EFFORT_PATTERNS = [/facile/, /moyen/, /\bdur/, /a fond/]

export const nearestEffort = (value: number) =>
  EFFORTS.reduce((best, effort) =>
    Math.abs(effort.value - value) < Math.abs(best.value - value) ? effort : best,
  )

export interface SessionText {
  sport?: SportId
  km?: string
  minutes?: string
  effort?: number
}

/** « course 6 km 32 min dur » remplit le formulaire. Ce qui manque n'est pas renvoyé. */
export function parseSessionText(text: string): SessionText {
  const normalized = normalizeText(text)
  const result: SessionText = {}

  const sport = SPORTS.find(({ pattern }) => pattern.test(normalized))
  if (sport) result.sport = sport.id

  const distance = normalized.match(/(\d+(?:[.,]\d+)?)\s*km/)
  if (distance) result.km = distance[1]!.replace('.', ',')

  const hours = normalized.match(/(\d+)\s*h\s*(\d{1,2})?(?!\w)/)
  const minutes = normalized.match(/(\d+)\s*(?:min|mn)/)
  if (hours) result.minutes = String(Number(hours[1]) * 60 + Number(hours[2] ?? 0))
  else if (minutes) result.minutes = minutes[1]!

  const effortIndex = EFFORT_PATTERNS.findIndex((pattern) => pattern.test(normalized))
  if (effortIndex >= 0) result.effort = EFFORTS[effortIndex]!.value
  return result
}

/** « 5 min 20 au km » en course, « 22,4 km/h de moyenne » sinon. Vide si incalculable. */
export function describePace(sport: SportId, minutes: number, km: number): string {
  if (!minutes || !km) return ''
  if (sport !== 'run') return `${formatDecimal((km / minutes) * 60)} km/h de moyenne`
  const secondsPerKm = Math.floor((minutes / km) * 60)
  const seconds = String(secondsPerKm % 60).padStart(2, '0')
  return `${Math.floor(secondsPerKm / 60)} min ${seconds} au km`
}


import sportJson from '@root/donnees/zones-et-sports.json'
import { SPORT_COLORS, ZONE_IDS, type SavedSport, type SportColor } from '@forme/shared'
import { formatDecimal, normalizeText } from './format'
import { FORMER_NAMES, SPORT_PRESETS, type SportPreset, type ZoneShares } from './sportPresets'

export interface Sport extends Omit<SportPreset, 'pattern'> {
  pattern: RegExp | null
  /** Dans la liste de la personne. */
  isActive: boolean
}

const evenShares = (zones: readonly (typeof ZONE_IDS)[number][]): ZoneShares =>
  Object.fromEntries(zones.map((zone) => [zone, 1 / zones.length]))

export const UNKNOWN_SPORT: Sport = {
  id: '',
  name: 'Sport',
  hasDistance: false,
  color: 'orange',
  shares: evenShares(ZONE_IDS),
  pattern: null,
  isActive: false,
}

/**
 * Tous les sports connus : le catalogue, avec les réglages de la personne, puis les siens.
 * Un sport déjà utilisé dans une séance est actif, même sans avoir été choisi.
 */
export function buildSports(
  saved: (SavedSport & { id: string })[],
  usedIds: ReadonlySet<string>,
): Sport[] {
  const savedById = new Map(saved.map((sport) => [sport.id, sport]))
  const presets = SPORT_PRESETS.map((preset): Sport => {
    const own = savedById.get(preset.id)
    if (own) return withSavedValues(own, preset)
    const isActive = usedIds.has(preset.id)
    const name = (isActive && FORMER_NAMES[preset.id]) || preset.name
    return { ...preset, name, isActive }
  })
  const presetIds = new Set(SPORT_PRESETS.map(({ id }) => id))
  const created = saved
    .filter(({ id }) => !presetIds.has(id))
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((sport) => withSavedValues(sport))
  return [...presets, ...created]
}

function withSavedValues(sport: SavedSport & { id: string }, preset?: SportPreset): Sport {
  const { id, name, hasDistance, color, zones, isArchived } = sport
  return {
    id,
    name,
    hasDistance,
    color,
    shares: zones ? evenShares(zones) : (preset?.shares ?? UNKNOWN_SPORT.shares),
    pattern: preset?.pattern ?? null,
    isActive: !isArchived,
  }
}

/** Garde la couleur souhaitée si elle est libre, sinon prend la moins utilisée. */
export function pickColor(used: SportColor[], wanted?: SportColor): SportColor {
  if (wanted && !used.includes(wanted)) return wanted
  const countOf = (color: SportColor) => used.filter((other) => other === color).length
  return SPORT_COLORS.reduce((best, color) => (countOf(color) < countOf(best) ? color : best))
}

/** Le nom choisi par la personne passe avant les mots du catalogue. */
function findSportInText(text: string, sports: readonly Sport[]): Sport | undefined {
  const byName = sports
    .filter(({ name }) => text.includes(normalizeText(name)))
    .sort((a, b) => b.name.length - a.name.length)
  return byName[0] ?? sports.find(({ pattern }) => pattern?.test(text))
}

export const EFFORTS = sportJson.ressentis.map(({ nom, rpe }) => ({ label: nom, value: rpe }))
const EFFORT_PATTERNS = [/facile/, /moyen/, /\bdur/, /a fond/]

export const nearestEffort = (value: number) =>
  EFFORTS.reduce((best, effort) =>
    Math.abs(effort.value - value) < Math.abs(best.value - value) ? effort : best,
  )

export interface SessionText {
  sport?: string
  km?: string
  minutes?: string
  effort?: number
}

/** « course 6 km 32 min dur » remplit le formulaire. Ce qui manque n'est pas renvoyé. */
export function parseSessionText(text: string, sports: readonly Sport[]): SessionText {
  const normalized = normalizeText(text)
  const result: SessionText = {}

  const sport = findSportInText(normalized, sports)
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
export function describePace(sport: string, minutes: number, km: number): string {
  if (!minutes || !km) return ''
  if (sport !== 'run') return `${formatDecimal((km / minutes) * 60)} km/h de moyenne`
  const secondsPerKm = Math.floor((minutes / km) * 60)
  const seconds = String(secondsPerKm % 60).padStart(2, '0')
  return `${Math.floor(secondsPerKm / 60)} min ${seconds} au km`
}


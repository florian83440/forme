import sportJson from '@root/donnees/zones-et-sports.json'
import { ZONE_IDS, type Session, type ZoneId } from '@forme/shared'
import { daysBetween, type IsoDate } from './dates'
import { countDoneSets, zonesOf } from './exercises'
import { sessionLoad } from './load'
import { UNKNOWN_SPORT, type Sport } from './sports'

export const ZONE_NAMES: Record<ZoneId, string> = sportJson.zones

export type FatigueLevel = 0 | 1 | 2 | 3
export const FATIGUE_LEVELS = sportJson.niveauxFatigue.map(({ niveau }) => niveau)
const FATIGUE_THRESHOLDS = sportJson.niveauxFatigue.map(({ aPartirDe }) => aPartirDe)
const HALF_LIFE_DIVISOR_DAYS = 2
const RECOVERED_BELOW = 45
export const FATIGUE_WINDOW_DAYS = 14

export interface ZoneState {
  id: ZoneId
  name: string
  /** Charge brute reçue. */
  load: number
  /** Charge reçue, diminuée par les jours de repos. */
  fatigue: number
  level: FatigueLevel
  loadBySport: { name: string; load: number }[]
}

/** Part de la charge d'une séance reçue par chaque zone. */
export function zoneShares(session: Session, sports: readonly Sport[]): Record<ZoneId, number> {
  const shares = Object.fromEntries(ZONE_IDS.map((zone) => [zone, 0])) as Record<ZoneId, number>
  const worked = session.exercises.filter((exercise) => countDoneSets(exercise) > 0)
  const setCount = worked.reduce((sum, exercise) => sum + countDoneSets(exercise), 0)
  if (!setCount) {
    const sport = sports.find(({ id }) => id === session.sport) ?? UNKNOWN_SPORT
    return { ...shares, ...sport.shares }
  }
  for (const exercise of worked) {
    const weights = Object.entries(zonesOf(exercise)) as [ZoneId, number][]
    const totalWeight = weights.reduce((sum, [, weight]) => sum + weight, 0)
    for (const [zone, weight] of weights) {
      shares[zone] += ((weight / totalWeight) * countDoneSets(exercise)) / setCount
    }
  }
  return shares
}

export const fatigueLevel = (fatigue: number) =>
  FATIGUE_THRESHOLDS.reduce(
    (level, threshold, index) => (fatigue >= threshold ? index : level),
    0,
  ) as FatigueLevel

export const recoveryDays = (fatigue: number) =>
  Math.max(1, Math.ceil(HALF_LIFE_DIVISOR_DAYS * Math.log(fatigue / RECOVERED_BELOW)))

/** État de chaque zone au jour donné. Les séances qui suivent ce jour sont ignorées. */
export function computeZones(
  sessions: Session[],
  at: IsoDate,
  sports: readonly Sport[],
): ZoneState[] {
  const counted = sessions
    .filter((session) => session.date <= at)
    .map((session) => ({
      sport: session.sport,
      load: sessionLoad(session),
      shares: zoneShares(session, sports),
      decay: Math.exp(-daysBetween(session.date, at) / HALF_LIFE_DIVISOR_DAYS),
    }))
  return ZONE_IDS.map((zone) => {
    const loadOf = (sport: string) =>
      Math.round(
        counted
          .filter((session) => session.sport === sport)
          .reduce((sum, session) => sum + session.load * session.shares[zone], 0),
      )
    const loadBySport = sports.map(({ id, name }) => ({ name, load: loadOf(id) })).filter(
      ({ load }) => load > 0,
    )
    const fatigue = counted.reduce(
      (sum, session) => sum + session.load * session.shares[zone] * session.decay,
      0,
    )
    return {
      id: zone,
      name: ZONE_NAMES[zone],
      load: loadBySport.reduce((sum, { load }) => sum + load, 0),
      fatigue,
      level: fatigueLevel(fatigue),
      loadBySport,
    }
  })
}

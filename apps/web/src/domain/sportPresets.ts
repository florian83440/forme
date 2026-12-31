import sportJson from '@root/donnees/zones-et-sports.json'
import { ZONE_IDS, type SportColor, type ZoneId } from '@forme/shared'

export type ZoneShares = Partial<Record<ZoneId, number>>

export interface SportPreset {
  id: string
  name: string
  hasDistance: boolean
  color: SportColor
  /** Part de la charge reçue par chaque zone. Le total fait 1. */
  shares: ZoneShares
  /** Mots qui désignent ce sport dans une séance écrite en texte. */
  pattern: RegExp
}

const LOAD_SHARES: Record<ZoneId, Record<string, number>> = sportJson.partDeChargeParZone
const documentedShares = (sportName: string): ZoneShares =>
  Object.fromEntries(ZONE_IDS.map((zone) => [zone, LOAD_SHARES[zone][sportName] ?? 0]))

/** Nom des sports dans les séances notées avant que chacun choisisse les siens. */
export const FORMER_NAMES: Record<string, string> = {
  gym: 'Salle + sac',
  combat: 'Karaté + boxe',
}

/**
 * Sports proposés d'office. Les quatre premiers suivent zones-et-sports.json ;
 * les répartitions des autres sont des hypothèses simples, à ajuster.
 */
export const SPORT_PRESETS: readonly SportPreset[] = [
  {
    id: 'gym',
    name: 'Salle',
    hasDistance: false,
    color: 'orange',
    shares: documentedShares('Salle + sac'),
    pattern: /salle|muscu|\bsac\b/,
  },
  {
    id: 'combat',
    name: 'Sport de combat',
    hasDistance: false,
    color: 'violet',
    shares: documentedShares('Karaté + boxe'),
    pattern: /karat|boxe|judo|lutte|mma|combat/,
  },
  {
    id: 'run',
    name: 'Course à pied',
    hasDistance: true,
    color: 'blue',
    shares: documentedShares('Course à pied'),
    pattern: /\bcour(se|ir|u)|footing|jogging|\brun/,
  },
  {
    id: 'ride',
    name: 'Vélo',
    hasDistance: true,
    color: 'green',
    shares: documentedShares('Vélo'),
    pattern: /velo|cycl/,
  },
  {
    id: 'swim',
    name: 'Natation',
    hasDistance: true,
    color: 'blue',
    shares: { sho: 0.25, bac: 0.25, arm: 0.2, abs: 0.1, thi: 0.1, glu: 0.1 },
    pattern: /natation|nage|piscine/,
  },
  {
    id: 'walk',
    name: 'Marche, rando',
    hasDistance: true,
    color: 'green',
    shares: { thi: 0.35, cal: 0.35, glu: 0.25, abs: 0.05 },
    pattern: /march|rando/,
  },
  {
    id: 'football',
    name: 'Football',
    hasDistance: false,
    color: 'green',
    shares: { thi: 0.4, cal: 0.3, glu: 0.2, abs: 0.1 },
    pattern: /\bfoot(ball)?\b|futsal/,
  },
  {
    id: 'basketball',
    name: 'Basket',
    hasDistance: false,
    color: 'orange',
    shares: { thi: 0.35, cal: 0.3, glu: 0.15, sho: 0.1, arm: 0.05, abs: 0.05 },
    pattern: /basket/,
  },
  {
    id: 'racket',
    name: 'Tennis, padel',
    hasDistance: false,
    color: 'violet',
    shares: { sho: 0.2, arm: 0.2, thi: 0.25, cal: 0.2, abs: 0.15 },
    pattern: /tennis|padel|badminton|squash/,
  },
  {
    id: 'climbing',
    name: 'Escalade',
    hasDistance: false,
    color: 'orange',
    shares: { bac: 0.3, arm: 0.35, sho: 0.15, abs: 0.1, thi: 0.1 },
    pattern: /escalade|grimpe|\bbloc\b/,
  },
  {
    id: 'yoga',
    name: 'Yoga, pilates',
    hasDistance: false,
    color: 'violet',
    shares: { abs: 0.4, bac: 0.2, glu: 0.15, thi: 0.15, sho: 0.1 },
    pattern: /yoga|pilates/,
  },
  {
    id: 'dance',
    name: 'Danse',
    hasDistance: false,
    color: 'violet',
    shares: { thi: 0.3, cal: 0.3, glu: 0.2, abs: 0.2 },
    pattern: /danse|zumba/,
  },
]

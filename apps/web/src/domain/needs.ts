import type { Profile } from '@forme/shared'

export const KCAL_PER_KG = 7700
const SEX_OFFSET = { h: 5, f: -161 } as const
const UNKNOWN_SEX_OFFSET = -78
const ROUNDING_KCAL = 50
const PROTEIN_PER_KG = 2
const HEALTHY_BMI_MIN = 18.5
const RESTING_MARGIN_KCAL = 25
/** En dessous, le rythme est trop faible pour annoncer une date. */
const MIN_PACE_KG = 0.04

export interface Needs {
  /** Dépense au repos (Mifflin-St Jeor). */
  resting: number
  /** Dépense totale, avec l'activité. */
  total: number
  /** -1 pour perdre du poids, 1 pour en prendre, 0 sinon. */
  direction: number
  advisedKcal: number
  advisedProtein: number
  /** Déficit de la semaine avec l'objectif de calories choisi. */
  weeklyDeficit: number
}

const roundTo = (value: number, step: number) => Math.round(value / step) * step

function activityFactor(sessionsPerWeek: number): number {
  if (sessionsPerWeek <= 2) return 1.375
  return sessionsPerWeek <= 5 ? 1.55 : 1.725
}

/** Renvoie null tant que le poids, la taille ou l'âge manquent. */
export function computeNeeds(profile: Profile, weightKg: number | null): Needs | null {
  const { heightCm, ageYears, sex, goalKg } = profile
  if (!weightKg || !heightCm || !ageYears) return null
  const resting =
    10 * weightKg +
    6.25 * heightCm -
    5 * ageYears +
    (sex ? SEX_OFFSET[sex] : UNKNOWN_SEX_OFFSET)
  const total = resting * activityFactor(profile.targetSessions)
  const direction = goalKg ? Math.sign(goalKg - weightKg) : 0
  const dailyChange = (direction * profile.ratePerWeekKg * KCAL_PER_KG) / 7
  const advisedKcal = roundTo(Math.max(resting, total + dailyChange), ROUNDING_KCAL)
  return {
    resting,
    total,
    direction,
    advisedKcal,
    advisedProtein: roundTo(PROTEIN_PER_KG * weightKg, 10),
    weeklyDeficit: roundTo((total - (profile.targetKcal ?? advisedKcal)) * 7, ROUNDING_KCAL),
  }
}

export interface GoalForecast {
  pacePerWeekKg: number
  weeks: number
}

/** Renvoie null si les calories choisies ne mènent pas vers le poids visé. */
export function forecastGoal(
  needs: Needs,
  weightKg: number,
  goalKg: number,
): GoalForecast | null {
  const pace = needs.weeklyDeficit / KCAL_PER_KG
  if (!needs.direction || pace * -needs.direction <= MIN_PACE_KG) return null
  return {
    pacePerWeekKg: Math.abs(pace),
    weeks: Math.ceil(Math.abs(goalKg - weightKg) / Math.abs(pace)),
  }
}

export const isGoalVeryLow = (goalKg: number, heightCm: number) =>
  goalKg / (heightCm / 100) ** 2 < HEALTHY_BMI_MIN

export const isBelowResting = (targetKcal: number, needs: Needs) =>
  targetKcal < needs.resting - RESTING_MARGIN_KCAL

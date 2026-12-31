/** Les jours sont des textes « 2026-01-05 », dans le fuseau de l'appareil. */
export type IsoDate = string

export const DAYS_PER_WEEK = 7
export const DAY_NAMES = [
  'lundi',
  'mardi',
  'mercredi',
  'jeudi',
  'vendredi',
  'samedi',
  'dimanche',
] as const
export const SHORT_DAY_NAMES = ['Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.', 'Dim.'] as const

const MS_PER_DAY = 86_400_000
const SATURDAY_INDEX = 5

// Calculs en UTC à midi pile près : aucun changement d'heure ne décale un jour.
const toUtc = (date: IsoDate) => Date.parse(`${date}T00:00:00Z`)

export function toIsoDate(moment: Date): IsoDate {
  const month = String(moment.getMonth() + 1).padStart(2, '0')
  const day = String(moment.getDate()).padStart(2, '0')
  return `${moment.getFullYear()}-${month}-${day}`
}

export const addDays = (date: IsoDate, days: number): IsoDate =>
  new Date(toUtc(date) + days * MS_PER_DAY).toISOString().slice(0, 10)

export const daysBetween = (from: IsoDate, to: IsoDate) =>
  Math.round((toUtc(to) - toUtc(from)) / MS_PER_DAY)

/** 0 pour lundi, 6 pour dimanche. */
export const weekdayIndex = (date: IsoDate) => (new Date(toUtc(date)).getUTCDay() + 6) % 7

export const startOfWeek = (date: IsoDate) => addDays(date, -weekdayIndex(date))

export const weekDates = (monday: IsoDate) =>
  Array.from({ length: DAYS_PER_WEEK }, (_, index) => addDays(monday, index))

export const isWeekend = (date: IsoDate) => weekdayIndex(date) >= SATURDAY_INDEX

export const formatDate = (date: IsoDate, options: Intl.DateTimeFormatOptions) =>
  new Date(toUtc(date)).toLocaleDateString('fr-FR', { ...options, timeZone: 'UTC' })

/** « mercredi 30 décembre » */
export const formatLongDate = (date: IsoDate) =>
  formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' })

/** « 30 déc. » */
export const formatShortDate = (date: IsoDate) =>
  formatDate(date, { day: 'numeric', month: 'short' })

/** « 30/12 » */
export const formatTinyDate = (date: IsoDate) =>
  `${Number(date.slice(8, 10))}/${Number(date.slice(5, 7))}`

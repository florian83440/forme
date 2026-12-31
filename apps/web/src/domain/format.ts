const NBSP = '\u00a0'
const MINUTES_PER_HOUR = 60

/** 1400 devient « 1 400 ». */
export const formatNumber = (value: number) =>
  String(Math.round(value)).replace(/\B(?=(\d{3})+$)/g, NBSP)

/** 62.5 devient « 62,5 ». */
export const formatDecimal = (value: number, digits = 1) => {
  const factor = 10 ** digits
  return String(Math.round(value * factor) / factor).replace('.', ',')
}

export const formatKg = (value: number, digits = 1) => `${formatDecimal(value, digits)}${NBSP}kg`

export const formatKcal = (value: number) => `${formatNumber(value)}${NBSP}kcal`

/** 65 devient « 1 h 05 ». */
export function formatDuration(minutes: number): string {
  if (minutes < MINUTES_PER_HOUR) return `${minutes}${NBSP}min`
  const rest = minutes % MINUTES_PER_HOUR
  const hours = `${Math.floor(minutes / MINUTES_PER_HOUR)}${NBSP}h`
  return rest ? `${hours}${NBSP}${String(rest).padStart(2, '0')}` : hours
}

/** Lit un nombre positif écrit à la française. Renvoie 0 s'il est vide ou illisible. */
export function parsePositive(text: string): number {
  const value = Number.parseFloat(text.replace(/\s/g, '').replace(',', '.'))
  return value > 0 ? value : 0
}

/** Pour préremplir un champ : 0 et null donnent un champ vide. */
export const toFieldText = (value: number | null) =>
  value ? String(value).replace('.', ',') : ''

export const plural = (count: number, singular: string, plural = `${singular}s`) =>
  `${formatNumber(count)} ${count > 1 ? plural : singular}`

export const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)
export const upperFirst = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** Énumère : la première entrée garde sa majuscule. */
export const joinNames = (names: string[]) =>
  names.map((name, index) => (index ? lowerFirst(name) : name)).join(', ')

/** Minuscules, sans accent ni apostrophe, pour comparer deux textes. */
export const normalizeText = (text: string) =>
  text
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

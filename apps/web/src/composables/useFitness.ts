import { computed, ref } from 'vue'
import { addDays, daysBetween, formatLongDate, formatShortDate } from '@/domain/dates'
import { formatNumber, plural, upperFirst } from '@/domain/format'
import { fitnessBetween, formLevel, RELIABLE_AFTER_DAYS, totalLoad } from '@/domain/load'
import { FATIGUE_LEVELS } from '@/domain/zones'
import { allSports } from './useSports'
import { today } from './useToday'
import { currentMonday, doneSessions, expectedSessions } from './useTraining'

export const PAST_WEEKS = 5
const CURVE_DAYS = (PAST_WEEKS + 1) * 7
export const LAST_DAY_INDEX = CURVE_DAYS - 1
const LABEL_DAYS = [0, 14, 28, LAST_DAY_INDEX]

/** Couleurs de fatigue : gris, vert, jaune, rouge. Toujours avec le mot à côté. */
export const FATIGUE_COLORS = [
  'var(--fatigue-repos)',
  'var(--fatigue-basse)',
  'var(--fatigue-moyenne)',
  'var(--fatigue-haute)',
] as const
export const FATIGUE_LEGEND = FATIGUE_LEVELS.map((label, level) => ({
  label,
  color: FATIGUE_COLORS[level]!,
}))

const firstDay = computed(() => addDays(currentMonday.value, -PAST_WEEKS * 7))
export const curve = computed(() =>
  fitnessBetween(
    expectedSessions.value,
    firstDay.value,
    addDays(firstDay.value, LAST_DAY_INDEX),
    today.value,
  ),
)
export const curveLabels = computed(() =>
  LABEL_DAYS.map((index) => formatShortDate(addDays(firstDay.value, index))),
)
export const hasSessions = computed(() => doneSessions.value.length > 0)

/** Dernier jour réel de la courbe : aujourd'hui si une séance est faite, sinon hier. */
export const nowIndex = computed(() => {
  const index = daysBetween(firstDay.value, today.value)
  return doneSessions.value.some((session) => session.date === today.value) ? index : index - 1
})

const pickedDay = ref<number | null>(null)
export const shownDay = computed({
  get: () => pickedDay.value ?? nowIndex.value,
  set: (index: number) => {
    pickedDay.value = index === nowIndex.value ? null : index
  },
})
export const resetShownDay = () => {
  pickedDay.value = null
}
export const shownPoint = computed(() => curve.value[shownDay.value]!)

const daysUntilReliable = computed(() => {
  const first = doneSessions.value.reduce(
    (earliest, { date }) => (date < earliest ? date : earliest),
    today.value,
  )
  return Math.max(0, RELIABLE_AFTER_DAYS - daysBetween(first, today.value))
})

const FORM_TITLES = [
  'Tu es frais, place à l’intensité',
  'Charge et récupération équilibrées',
  'Tu charges plus que d’habitude',
  'Fatigue haute, pense à récupérer',
] as const
export const formTitle = computed(() => {
  if (!hasSessions.value) return 'Ta courbe commence à ta première séance'
  if (daysUntilReliable.value) return 'Ta courbe se construit'
  return FORM_TITLES[formLevel(curve.value[nowIndex.value]!)]
})
export const formText = computed(() =>
  daysUntilReliable.value
    ? `La condition devient fiable après 6 semaines de séances notées. Encore ${plural(daysUntilReliable.value, 'jour')}.`
    : 'Condition : ta base sur 6 semaines. Fatigue : tes 7 derniers jours.',
)

export const formStats = computed(() => {
  const { fitness, fatigue } = shownPoint.value
  const freshness = Math.round(fitness) - Math.round(fatigue)
  const sign = freshness > 0 ? '+' : freshness < 0 ? '−' : ''
  return [
    { label: 'Condition', value: formatNumber(fitness), color: 'var(--charbon)' },
    {
      label: 'Fatigue',
      value: formatNumber(fatigue),
      color: FATIGUE_COLORS[formLevel(shownPoint.value)],
    },
    { label: 'Fraîcheur', value: sign + formatNumber(Math.abs(freshness)), color: null },
  ]
})
export const shownDate = computed(() => {
  const text = upperFirst(formatLongDate(addDays(firstDay.value, shownDay.value)))
  return shownDay.value > nowIndex.value ? `${text} (prévu)` : text
})
export const shownDescription = computed(() => {
  const { fitness, fatigue } = shownPoint.value
  const level = FATIGUE_LEVELS[formLevel(shownPoint.value)]!.toLowerCase()
  return `${shownDate.value}, condition ${Math.round(fitness)}, fatigue ${Math.round(fatigue)}, ${level}`
})

const AVERAGE_MARGIN_PERCENT = 5
const loadOfWeek = (monday: string, onlyDone: boolean) => {
  const sunday = addDays(monday, 6)
  const source = onlyDone ? doneSessions.value : expectedSessions.value
  return totalLoad(source.filter(({ date }) => date >= monday && date <= sunday))
}

export const weeklyLoads = computed(() => {
  const past = Array.from({ length: PAST_WEEKS }, (_, index) => {
    const monday = addDays(firstDay.value, index * 7)
    const done = loadOfWeek(monday, true)
    return { label: formatShortDate(monday), done, total: done, isCurrent: false }
  })
  const current = {
    label: 'Cette sem.',
    done: loadOfWeek(currentMonday.value, true),
    total: loadOfWeek(currentMonday.value, false),
    isCurrent: true,
  }
  return [...past, current]
})

export const loadTitle = computed(() => {
  const past = weeklyLoads.value.filter((week) => !week.isCurrent && week.total)
  const current = weeklyLoads.value.at(-1)!
  if (!past.length) return 'Ta charge, semaine après semaine'
  const average = past.reduce((sum, week) => sum + week.total, 0) / past.length
  const gap = Math.round((current.total / average - 1) * 100)
  if (Math.abs(gap) < AVERAGE_MARGIN_PERCENT) return 'Semaine prévue dans ta moyenne'
  return `Semaine prévue ${Math.abs(gap)} % ${gap > 0 ? 'au-dessus' : 'en dessous'} de ta moyenne`
})
export const loadText = computed(() => {
  const { done, total } = weeklyLoads.value.at(-1)!
  if (!total) return 'Rien de noté ni de prévu cette semaine.'
  const rest =
    total > done
      ? `Encore ${formatNumber(total - done)} de prévu, en clair sur la barre.`
      : 'Tout est fait.'
  const week = expectedSessions.value.filter(
    ({ date }) => date >= currentMonday.value && date <= addDays(currentMonday.value, 6),
  )
  const shares = allSports.value.map(({ id, name }) => ({
    name: name.toLowerCase(),
    percent: Math.round((totalLoad(week.filter(({ sport }) => sport === id)) / total) * 100),
  }))
    .filter(({ percent }) => percent > 0)
    .map(({ name, percent }) => `${name} ${percent} %`)
  return `${rest} Part de chaque sport : ${shares.join(', ')}.`
})


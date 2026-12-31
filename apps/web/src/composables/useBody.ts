import type { ZoneId } from '@forme/shared'
import { computed, ref } from 'vue'
import { addDays } from '@/domain/dates'
import { formatNumber, plural } from '@/domain/format'
import {
  computeZones,
  FATIGUE_LEVELS,
  FATIGUE_WINDOW_DAYS,
  recoveryDays,
  type ZoneState,
} from '@/domain/zones'
import { FATIGUE_COLORS, FATIGUE_LEGEND } from './useFitness'
import { allSports } from './useSports'
import { today } from './useToday'
import { currentMonday, doneSessions, expectedSessions } from './useTraining'

export type BodyMode = 'fatigue' | 'load'

const LOAD_COLORS = ['var(--charge-0)', 'var(--charge-1)', 'var(--charge-2)', 'var(--charge-3)']
const LOAD_LABELS = ['Peu', 'Assez', 'Bien', 'Beaucoup']
/** Fatigue qui remplit toute la jauge. */
const FULL_FATIGUE = 150
const TIRED_LEVEL = 2

export const bodyMode = ref<BodyMode>('fatigue')
export const selectedZone = ref<ZoneId>('sho')
export const includesPlanned = ref(false)

const isFatigue = computed(() => bodyMode.value === 'fatigue')
const shownUntil = computed(() =>
  includesPlanned.value ? addDays(currentMonday.value, 6) : today.value,
)
/** Fatigue : 14 derniers jours, pour ne pas repartir de zéro le lundi. Charge : la semaine. */
const zones = computed(() => {
  const from = isFatigue.value
    ? addDays(shownUntil.value, -FATIGUE_WINDOW_DAYS)
    : currentMonday.value
  const source = includesPlanned.value ? expectedSessions.value : doneSessions.value
  return computeZones(
    source.filter((session) => session.date >= from),
    shownUntil.value,
    allSports.value,
  )
})
const highestLoad = computed(() => Math.max(1, ...zones.value.map((zone) => zone.load)))
const loadLevel = (zone: ZoneState) =>
  Math.min(LOAD_COLORS.length - 1, Math.floor((zone.load / highestLoad.value) * 4))

export const bodyZones = computed(() =>
  zones.value.map((zone) => ({
    id: zone.id,
    name: zone.name,
    value: isFatigue.value ? FATIGUE_LEVELS[zone.level]! : formatNumber(zone.load),
    percent: isFatigue.value
      ? Math.min(100, (zone.fatigue / FULL_FATIGUE) * 100)
      : (zone.load / highestLoad.value) * 100,
    color: isFatigue.value ? FATIGUE_COLORS[zone.level] : LOAD_COLORS[loadLevel(zone)]!,
  })),
)
export const bodyLegend = computed(() =>
  isFatigue.value
    ? FATIGUE_LEGEND
    : LOAD_COLORS.map((color, index) => ({ color, label: LOAD_LABELS[index]! })),
)

export const bodyTitle = computed(() => {
  if (!doneSessions.value.length) return 'Tes muscles'
  if (isFatigue.value) {
    const [freshest] = [...zones.value].sort((a, b) => a.fatigue - b.fatigue)
    return freshest!.level < TIRED_LEVEL
      ? `À travailler : ${freshest!.name.toLowerCase()}`
      : 'Tout fatigue, repose-toi'
  }
  const [lightest] = [...zones.value].sort((a, b) => a.load - b.load)
  return `Peu travaillé : ${lightest!.name.toLowerCase()}`
})
export const bodyDescription = computed(
  () =>
    `${isFatigue.value ? 'Fatigue' : 'Charge'} par muscle, corps de face et de dos : ` +
    bodyZones.value.map((zone) => `${zone.name} ${zone.value.toLowerCase()}`).join(', '),
)

export const zoneDetail = computed(() => {
  const zone = zones.value.find(({ id }) => id === selectedZone.value)!
  const loads = zone.loadBySport.map(({ name, load }) => `${name} ${load}`).join(', ')
  if (!isFatigue.value) {
    return { name: zone.name, text: loads || 'pas encore travaillé cette semaine' }
  }
  if (!zone.level) return { name: zone.name, text: `au repos.${loads && ` Charge : ${loads}`}` }
  const recovery =
    zone.level >= TIRED_LEVEL
      ? `, récupération dans environ ${plural(recoveryDays(zone.fatigue), 'jour')}`
      : ''
  const when = includesPlanned.value ? ' dimanche' : ''
  const level = FATIGUE_LEVELS[zone.level]!.toLowerCase()
  return { name: zone.name, text: `fatigue ${level}${when}${recovery}. Charge : ${loads}` }
})

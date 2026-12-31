import type { Profile } from '@forme/shared'
import { computed } from 'vue'
import { listOf, saveRecord } from '@/data/records'
import { computeNeeds } from '@/domain/needs'
import { today } from './useToday'

const PROFILE_ID = 'profile'
const DEFAULT_PROFILE: Profile = {
  goalKg: null,
  heightCm: null,
  ageYears: null,
  sex: null,
  ratePerWeekKg: 0.5,
  targetKcal: null,
  targetProtein: null,
  targetDays: 5,
  targetSessions: 4,
  isWeekendLight: false,
  theme: 'orange',
}

const profiles = listOf('profile')
const weighIns = listOf('weighIn')

export const profile = computed<Profile>(() => ({ ...DEFAULT_PROFILE, ...profiles.value[0] }))
export const sortedWeighIns = computed(() =>
  [...weighIns.value].sort((a, b) => a.date.localeCompare(b.date)),
)
export const startWeight = computed(() => sortedWeighIns.value[0]?.kg ?? null)
export const currentWeight = computed(() => sortedWeighIns.value.at(-1)?.kg ?? null)
export const needs = computed(() => computeNeeds(profile.value, currentWeight.value))

export async function updateProfile(changes: Partial<Profile>): Promise<void> {
  await saveRecord('profile', PROFILE_ID, { ...profile.value, ...changes })
  await fillMissingTargets()
}

export async function recordWeight(kg: number, date = today.value): Promise<void> {
  await saveRecord('weighIn', date, { date, kg })
  await fillMissingTargets()
}

/** Dès que le profil est complet, les objectifs vides prennent les valeurs conseillées. */
async function fillMissingTargets(): Promise<void> {
  const { targetKcal, targetProtein } = profile.value
  if (!needs.value || (targetKcal && targetProtein)) return
  await saveRecord('profile', PROFILE_ID, {
    ...profile.value,
    targetKcal: targetKcal ?? needs.value.advisedKcal,
    targetProtein: targetProtein ?? needs.value.advisedProtein,
  })
}

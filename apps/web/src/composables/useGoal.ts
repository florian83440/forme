import { computed } from 'vue'
import { addDays, formatDate } from '@/domain/dates'
import { formatDecimal, formatKcal, formatKg } from '@/domain/format'
import { forecastGoal, isBelowResting, isGoalVeryLow } from '@/domain/needs'
import { currentWeight, needs, profile, updateProfile } from './useProfile'
import { today } from './useToday'

const WEEKS_PER_YEAR = 52

/** Où mènent les calories choisies, en une phrase. */
export const goalExplanation = computed(() => {
  const { goalKg, targetKcal } = profile.value
  if (!needs.value || !goalKg || !currentWeight.value || !targetKcal) {
    return 'Complète les cases ci-dessous pour calculer tes besoins.'
  }
  if (!needs.value.direction) {
    return `Tu dépenses environ ${formatKcal(Math.round(needs.value.total / 50) * 50)} par jour.`
  }
  const forecast = forecastGoal(needs.value, currentWeight.value, goalKg)
  if (!forecast) return `Avec ${formatKcal(targetKcal)} par jour, tu ne vas pas vers ton poids visé.`
  const date = formatDate(addDays(today.value, forecast.weeks * 7), {
    day: 'numeric',
    month: 'long',
    ...(forecast.weeks > WEEKS_PER_YEAR && { year: 'numeric' }),
  })
  const pace = formatDecimal(forecast.pacePerWeekKg)
  return `Avec ${formatKcal(targetKcal)} par jour, environ ${pace} kg par semaine : ${formatKg(goalKg)} vers le ${date}.`
})
export const goalWarning = computed(() => {
  const { goalKg, heightCm, targetKcal } = profile.value
  if (goalKg && heightCm && isGoalVeryLow(goalKg, heightCm)) {
    return 'Ce poids visé est très bas pour ta taille. Parles-en à un médecin avant de te lancer.'
  }
  if (needs.value && targetKcal && isBelowResting(targetKcal, needs.value)) {
    const resting = formatKcal(Math.round(needs.value.resting / 50) * 50)
    return `C’est moins que ce que ton corps dépense au repos (${resting} environ). Remonte un peu pour garder ton muscle.`
  }
  return ''
})

export const canTakeAdvice = computed(
  () =>
    needs.value !== null &&
    (profile.value.targetKcal !== needs.value.advisedKcal ||
      profile.value.targetProtein !== needs.value.advisedProtein),
)
export const takeAdvice = () =>
  updateProfile({
    targetKcal: needs.value!.advisedKcal,
    targetProtein: needs.value!.advisedProtein,
  })

import { computed } from 'vue'
import { addDays } from '@/domain/dates'
import { countDoneSets } from '@/domain/exercises'
import { formatDecimal, formatDuration, plural } from '@/domain/format'
import { SNACK_SLOT, usualToDraft } from '@/domain/nutrition'
import { router } from '@/router'
import { openMealEditor } from './useMealEditor'
import { favorites, loggedMeal, logMeal } from './useNutrition'
import { openSessionForm } from './useSessionForm'
import { findSport } from './useSports'
import { today } from './useToday'
import { gymSession, sessions, type SavedSession } from './useTraining'

interface CoachCard {
  title: string
  text: string
  action: string
  run: () => unknown
}

export const goToGym = () => router.push('/seance')

export function gymAction(session: SavedSession): string {
  return session.exercises.some((exercise) => countDoneSets(exercise)) ? 'Reprendre' : 'Démarrer'
}

function describeGym(session: SavedSession): string {
  const all = session.exercises.reduce((sum, exercise) => sum + exercise.sets.length, 0)
  const done = session.exercises.reduce((sum, exercise) => sum + countDoneSets(exercise), 0)
  if (done) return `${done} séries sur ${all} faites`
  const duration = `environ ${formatDuration(session.minutes)}`
  return all ? `${plural(all, 'série')}, ${duration}` : `Prévue, ${duration}`
}

/** La carte de séance de l'accueil : une seule proposition, la plus utile maintenant. */
export const coachCard = computed<CoachCard>(() => {
  const ofToday = sessions.value.filter((session) => session.date === today.value)
  const gym = gymSession.value
  if (gym) {
    return {
      title: findSport('gym').name,
      text: describeGym(gym),
      action: gymAction(gym),
      run: goToGym,
    }
  }
  const planned = ofToday.find((session) => !session.isDone)
  if (planned) {
    const size = planned.km ? `${formatDecimal(planned.km)} km` : formatDuration(planned.minutes)
    return {
      title: findSport(planned.sport).name,
      text: `Prévu, ${size}`,
      action: 'Noter',
      run: () => openSessionForm(planned),
    }
  }
  if (!ofToday.length) {
    return {
      title: 'Rien de prévu',
      text: 'Une séance improvisée ?',
      action: 'Ajouter',
      run: () => openSessionForm(),
    }
  }
  if (!loggedMeal(today.value, SNACK_SLOT)) {
    const snack = favorites.value[SNACK_SLOT]
    return {
      title: 'Séance faite, recharge',
      text: snack
        ? `${snack.name}, ${Math.round(snack.protein)} g de protéines`
        : 'Une collation avec des protéines ?',
      action: 'Noter',
      run: () =>
        snack
          ? logMeal(today.value, SNACK_SLOT, usualToDraft(snack))
          : openMealEditor(SNACK_SLOT),
    }
  }
  const tomorrow = sessions.value
    .filter((session) => session.date === addDays(today.value, 1))
    .map((session) => findSport(session.sport).name.toLowerCase())
  return {
    title: 'Séance faite',
    text: `Demain : ${tomorrow.join(' et ') || 'repos'}`,
    action: 'Voir',
    run: () => router.push('/bilan'),
  }
})

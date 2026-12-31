import { computed, ref } from 'vue'
import { listOf, saveRecord } from '@/data/records'
import { askedQuestions, pendingQuestions, weightGoalOf, type SetupQuestionId } from '@/domain/setup'
import { currentWeight, profile } from './useProfile'

const SETUP_ID = 'setup'
const setups = listOf('setup')

export const isSetupOpen = ref(false)
export const answered = computed(() => setups.value[0]?.answered ?? [])
export const isSetupComplete = computed(() => setups.value[0]?.isComplete ?? false)

export const weightGoal = computed(() => weightGoalOf(profile.value.goalKg, currentWeight.value))
export const questions = computed(() => askedQuestions(weightGoal.value !== 'keep'))
export const pending = computed(() => pendingQuestions(questions.value, answered.value))

export const openSetup = () => {
  isSetupOpen.value = true
}

/** Chaque réponse est gardée tout de suite : on reprend où on s'est arrêté, sur tout appareil. */
export const markAnswered = (id: SetupQuestionId) =>
  saveRecord('setup', SETUP_ID, {
    answered: [...new Set([...answered.value, id])],
    isComplete: isSetupComplete.value || id === 'plan',
  })

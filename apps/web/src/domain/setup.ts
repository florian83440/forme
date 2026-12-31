export const SETUP_CHAPTERS = ['Tes envies', 'Ton objectif', 'Toi', 'Ta semaine'] as const

/** Une question par écran. Le numéro est celui du chapitre. */
const SETUP_QUESTIONS = [
  { id: 'theme', chapter: 0 },
  { id: 'sports', chapter: 0 },
  { id: 'sessions', chapter: 0 },
  { id: 'weight', chapter: 1 },
  { id: 'goal', chapter: 1 },
  { id: 'rate', chapter: 1 },
  { id: 'sex', chapter: 2 },
  { id: 'height', chapter: 2 },
  { id: 'age', chapter: 2 },
  { id: 'days', chapter: 3 },
  { id: 'weekend', chapter: 3 },
  { id: 'plan', chapter: 3 },
] as const

export type SetupQuestion = (typeof SETUP_QUESTIONS)[number]
export type SetupQuestionId = SetupQuestion['id']

/** Sans kilos à perdre ni à prendre, la question du rythme n'a pas de sens. */
export const askedQuestions = (hasWeightGoal: boolean): SetupQuestion[] =>
  SETUP_QUESTIONS.filter(({ id }) => id !== 'rate' || hasWeightGoal)

export const pendingQuestions = (asked: SetupQuestion[], answered: readonly string[]) =>
  asked.filter(({ id }) => !answered.includes(id))

/** Une part de l'assiette se remplit quand toutes les questions de son chapitre ont une réponse. */
export const filledChapters = (asked: SetupQuestion[], answered: readonly string[]): boolean[] =>
  SETUP_CHAPTERS.map(
    (_, index) => !pendingQuestions(asked, answered).some(({ chapter }) => chapter === index),
  )

export type WeightGoal = 'lose' | 'keep' | 'gain'

export function weightGoalOf(goalKg: number | null, weightKg: number | null): WeightGoal | null {
  if (!goalKg || !weightKg) return null
  if (goalKg === weightKg) return 'keep'
  return goalKg < weightKg ? 'lose' : 'gain'
}

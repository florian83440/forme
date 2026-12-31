import { computed } from 'vue'
import { formatKcal } from '@/domain/format'
import { describeMeal, SLOTS } from '@/domain/nutrition'
import { openMealEditor, prepareMeal } from './useMealEditor'
import { lastEntry, loggedMeal, logMeal, proposedMeal } from './useNutrition'
import { today } from './useToday'

const MAX_BUTTON_LENGTH = 16

const shorten = (text: string) =>
  text.length > MAX_BUTTON_LENGTH ? `${text.slice(0, MAX_BUTTON_LENGTH - 1).trim()}…` : text

/** Les quatre repas du jour, tels que l'accueil les montre. */
export const todayMeals = computed(() =>
  SLOTS.map((slot, index) => {
    const logged = loggedMeal(today.value, index)
    const proposal = logged ? null : proposedMeal(index)
    const proposalName = proposal ? describeMeal(index, proposal) : ''
    return {
      label: slot.label,
      isLogged: logged !== null,
      kcal: logged ? formatKcal(logged.kcal) : '',
      description: logged
        ? describeMeal(index, logged)
        : proposal
          ? `Prévu : ${proposalName}`
          : 'À noter',
      buttonLabel: `+ ${proposal ? shorten(proposalName) : 'Noter'}`,
      buttonHint: `Noter ${proposalName ? `${proposalName} pour ` : ''}${slot.withArticle}`,
      open: () => openMealEditor(index),
      /** Un seul geste s'il y a une proposition, sinon on ouvre la saisie. */
      log: async () => {
        if (!proposal) return openMealEditor(index)
        await logMeal(today.value, index, proposal)
        prepareMeal()
      },
    }
  }),
)

export const clearEntryMessage = () => {
  lastEntry.value = null
}

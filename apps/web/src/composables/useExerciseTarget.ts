import type { ZoneId } from '@forme/shared'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { addTemplateExercise } from './useTemplates'
import { addExercise, addPastExercise, startGymSession } from './useTraining'

interface ExerciseTarget {
  /** Écran où revenir après le choix, sur téléphone. */
  path: string
  add: (name: string, zone: ZoneId | null) => Promise<void>
}

/** Ce que remplit la liste d'exercices : une séance type, une séance passée ou celle en cours. */
export function useExerciseTarget() {
  const route = useRoute()
  return computed<ExerciseTarget>(() => {
    const id = String(route.params.id)
    if (route.meta.edits === 'template') {
      return {
        path: `/seance/types/${id}`,
        add: (name, zone) => addTemplateExercise(id, name, zone),
      }
    }
    if (route.meta.edits === 'past-session') {
      return { path: `/sport/seance/${id}`, add: (name, zone) => addPastExercise(id, name, zone) }
    }
    return {
      path: '/seance',
      add: async (name, zone) => {
        // Choisir un exercice sans séance en cours en démarre une.
        await startGymSession()
        await addExercise(name, zone)
      },
    }
  })
}

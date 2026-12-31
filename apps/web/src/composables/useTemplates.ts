import type { SessionTemplate, ZoneId } from '@forme/shared'
import { computed } from 'vue'
import { deleteRecord, findRecord, listOf, saveRecord, type WithId } from '@/data/records'
import { startExercise } from '@/domain/exercises'
import { normalizeText } from '@/domain/format'
import { previousExercise } from './useTraining'

export type SavedTemplate = WithId<SessionTemplate>

const savedTemplates = listOf('sessionTemplate')
export const templates = computed(() =>
  [...savedTemplates.value].sort((a, b) => a.createdAt - b.createdAt),
)

export async function createTemplate(name: string): Promise<string> {
  const id = crypto.randomUUID()
  await saveRecord('sessionTemplate', id, { name, exercises: [], createdAt: Date.now() })
  return id
}

export async function updateTemplate(
  id: string,
  changes: Partial<SessionTemplate>,
): Promise<void> {
  const template = findRecord('sessionTemplate', id)
  if (template) await saveRecord('sessionTemplate', id, { ...template, ...changes })
}

export const removeTemplate = (id: string) => deleteRecord('sessionTemplate', id)

export const addTemplateExercise = (id: string, name: string, zone: ZoneId | null) =>
  updateTemplate(id, {
    exercises: [
      ...(findRecord('sessionTemplate', id)?.exercises ?? []),
      startExercise(name, zone, previousExercise(name)),
    ],
  })

/** Message à afficher si le nom ne convient pas, sinon une chaîne vide. */
export function templateNameError(name: string, exceptId: string | null): string {
  const wanted = normalizeText(name.trim())
  if (!wanted) return 'Donne un nom à ta séance type.'
  const isTaken = templates.value.some(
    (template) => template.id !== exceptId && normalizeText(template.name) === wanted,
  )
  return isTaken ? 'Tu as déjà une séance type à ce nom. Choisis-en un autre.' : ''
}

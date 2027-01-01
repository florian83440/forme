import {
  recordSchemas,
  type Change,
  type RecordDataMap,
  type RecordType,
} from '@forme/shared'
import { computed, shallowReactive } from 'vue'
import { readAllRecords, saveRecords, type StoredRecord } from './localDatabase'

/**
 * Toutes les données de l'app, en mémoire et dans IndexedDB.
 * L'écran lit la mémoire : une saisie s'affiche tout de suite, avec ou sans réseau.
 */
const records = shallowReactive(new Map<string, StoredRecord>())
const listeners = new Set<() => void>()

const keyOf = (type: RecordType, id: string) => `${type}/${id}`

export type WithId<Data> = Data & { id: string }

/**
 * Met une donnée au format actuel : l'appareil et le serveur gardent celles des versions passées.
 * Un type ou un format plus récent que cette version reste tel quel, pour ne rien perdre.
 */
function upgrade<Stored extends { type: RecordType; data: unknown }>(record: Stored): Stored {
  if (record.data === null) return record
  const parsed = recordSchemas[record.type]?.safeParse(record.data)
  return parsed?.success ? { ...record, data: parsed.data } : record
}

export async function loadRecords(): Promise<void> {
  for (const record of await readAllRecords()) {
    records.set(keyOf(record.type, record.id), upgrade(record))
  }
}

export const forgetRecords = () => records.clear()

export const onLocalChange = (listener: () => void) => listeners.add(listener)

export function listOf<Type extends RecordType>(type: Type) {
  return computed(() => {
    const list: WithId<RecordDataMap[Type]>[] = []
    for (const record of records.values()) {
      if (record.type === type && record.data !== null) {
        list.push({ ...(record.data as RecordDataMap[Type]), id: record.id })
      }
    }
    return list
  })
}

export function findRecord<Type extends RecordType>(
  type: Type,
  id: string,
): RecordDataMap[Type] | null {
  return (records.get(keyOf(type, id))?.data as RecordDataMap[Type] | undefined) ?? null
}

async function write(changes: Omit<Change, 'updatedAt'>[]): Promise<void> {
  const now = Date.now()
  const stored = changes.map(({ type, id, data }): StoredRecord => {
    const previous = records.get(keyOf(type, id))
    return {
      type,
      id,
      // Le schéma retire les champs en trop et copie l'objet : IndexedDB refuse ceux de Vue.
      data: data === null ? null : recordSchemas[type].parse(data),
      // Deux modifications dans la même milliseconde gardent leur ordre.
      updatedAt: Math.max(now, (previous?.updatedAt ?? 0) + 1),
      isDirty: 1,
    }
  })
  for (const record of stored) records.set(keyOf(record.type, record.id), record)
  await saveRecords(stored)
  for (const listener of listeners) listener()
}

export const saveRecord = <Type extends RecordType>(
  type: Type,
  id: string,
  data: RecordDataMap[Type],
) => write([{ type, id, data }])

export const deleteRecord = (type: RecordType, id: string) => write([{ type, id, data: null }])

export const importRecords = (changes: Change[]) => write(changes)

export const exportRecords = (): Change[] =>
  [...records.values()]
    .filter((record) => record.data !== null)
    .map(({ type, id, data, updatedAt }) => ({ type, id, data, updatedAt }) as Change)

export const dirtyRecords = () => [...records.values()].filter((record) => record.isDirty)
export const dirtyCount = computed(() => dirtyRecords().length)

/** Range la réponse du serveur, sans écraser une saisie faite pendant l'envoi. */
export async function applySync(
  sent: StoredRecord[],
  received: Change[],
  cursor: number,
): Promise<void> {
  const updates = new Map<string, StoredRecord>()
  for (const record of sent) {
    const key = keyOf(record.type, record.id)
    if (records.get(key) === record) updates.set(key, { ...record, isDirty: 0 })
  }
  for (const change of received) {
    const key = keyOf(change.type, change.id)
    const local = updates.get(key) ?? records.get(key)
    if (local?.isDirty && local.updatedAt > change.updatedAt) continue
    updates.set(key, { ...upgrade(change), isDirty: 0 })
  }
  await saveRecords([...updates.values()], cursor)
  for (const [key, record] of updates) {
    // Une saisie a pu arriver pendant l'écriture : elle reste prioritaire.
    const current = records.get(key)
    if (current?.isDirty && current.updatedAt > record.updatedAt) {
      await saveRecords([current])
      continue
    }
    records.set(key, record)
  }
}

import type { RecordType } from '@forme/shared'
import { openDB, type DBSchema } from 'idb'

export interface StoredRecord {
  type: RecordType
  id: string
  /** null : supprimé. */
  data: unknown
  updatedAt: number
  /** 1 tant que le serveur n'a pas reçu la modification. */
  isDirty: 0 | 1
}

export interface LocalAccount {
  id: string
  name: string
}

interface LocalSchema extends DBSchema {
  records: { key: [RecordType, string]; value: StoredRecord }
  settings: { key: 'account' | 'cursor'; value: LocalAccount | number }
}

const connection = openDB<LocalSchema>('forme', 1, {
  upgrade(database) {
    database.createObjectStore('records', { keyPath: ['type', 'id'] })
    database.createObjectStore('settings')
  },
})

export const readAllRecords = async () => (await connection).getAll('records')

export async function saveRecords(records: StoredRecord[], cursor?: number): Promise<void> {
  const transaction = (await connection).transaction(['records', 'settings'], 'readwrite')
  for (const record of records) void transaction.objectStore('records').put(record)
  if (cursor !== undefined) void transaction.objectStore('settings').put(cursor, 'cursor')
  await transaction.done
}

export const readCursor = async () =>
  ((await (await connection).get('settings', 'cursor')) as number | undefined) ?? 0

export const readAccount = async () =>
  ((await (await connection).get('settings', 'account')) as LocalAccount | undefined) ?? null

export const saveAccount = async (account: LocalAccount) => {
  await (await connection).put('settings', account, 'account')
}

export async function clearLocalData(): Promise<void> {
  const transaction = (await connection).transaction(['records', 'settings'], 'readwrite')
  void transaction.objectStore('records').clear()
  void transaction.objectStore('settings').clear()
  await transaction.done
}

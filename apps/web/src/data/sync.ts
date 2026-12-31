import { MAX_CHANGES_PER_SYNC, type SyncResponse } from '@forme/shared'
import { ref } from 'vue'
import { callApi, isOffline, isUnauthorized } from './api'
import { readCursor } from './localDatabase'
import { applySync, dirtyRecords, onLocalChange } from './records'

export type SyncState = 'idle' | 'running' | 'offline' | 'failed'

const AFTER_CHANGE_DELAY_MS = 800
const REFRESH_INTERVAL_MS = 60_000

export const syncState = ref<SyncState>('idle')
export const lastSyncAt = ref<Date | null>(null)

let running: Promise<void> | null = null
let isRequestedAgain = false
let isActive = false
let delay: ReturnType<typeof setTimeout> | undefined
let accountId = ''
let handleSignedOut: () => void = () => {}

export function startSync(openAccountId: string, onSignedOut: () => void): void {
  isActive = true
  accountId = openAccountId
  // L'heure affichée ne doit pas être celle du compte précédent.
  lastSyncAt.value = null
  handleSignedOut = onSignedOut
  void syncNow()
}

export function stopSync(): void {
  isActive = false
  clearTimeout(delay)
  syncState.value = 'idle'
}

/** Une seule synchronisation à la fois. Une demande pendant l'envoi en relance une ensuite. */
export function syncNow(): Promise<void> {
  if (!isActive) return Promise.resolve()
  if (running) {
    isRequestedAgain = true
    return running
  }
  running = exchange().finally(() => {
    running = null
    if (isRequestedAgain) {
      isRequestedAgain = false
      void syncNow()
    }
  })
  return running
}

async function exchange(): Promise<void> {
  syncState.value = 'running'
  try {
    let hasMore = true
    while (hasMore && isActive) {
      const sent = dirtyRecords().slice(0, MAX_CHANGES_PER_SYNC)
      const response = await callApi<SyncResponse>('POST', '/sync', {
        accountId,
        cursor: await readCursor(),
        changes: sent.map(({ type, id, data, updatedAt }) => ({ type, id, data, updatedAt })),
      })
      // Déconnexion pendant l'envoi : ne rien réécrire sur l'appareil.
      if (!isActive) return
      await applySync(sent, response.changes, response.cursor)
      hasMore = response.hasMore || sent.length === MAX_CHANGES_PER_SYNC
    }
    syncState.value = 'idle'
    lastSyncAt.value = new Date()
  } catch (error) {
    if (isUnauthorized(error)) {
      stopSync()
      handleSignedOut()
      return
    }
    syncState.value = isOffline(error) ? 'offline' : 'failed'
    if (!isOffline(error)) console.error('Synchronisation refusée', error)
  }
}

onLocalChange(() => {
  clearTimeout(delay)
  delay = setTimeout(() => void syncNow(), AFTER_CHANGE_DELAY_MS)
})
window.addEventListener('online', () => void syncNow())
document.addEventListener('visibilitychange', () => void syncNow())
setInterval(() => {
  if (document.visibilityState === 'visible') void syncNow()
}, REFRESH_INTERVAL_MS)

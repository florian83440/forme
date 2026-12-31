import type { AccountStatus } from '@forme/shared'
import { ref } from 'vue'
import { ApiError, callApi, errorMessage } from './api'
import { clearLocalData, readAccount, saveAccount, type LocalAccount } from './localDatabase'
import { dirtyCount, forgetRecords, loadRecords } from './records'
import { startSync, stopSync, syncNow } from './sync'

export type AccountState = 'loading' | 'setup' | 'signed-out' | 'signed-in' | 'unreachable'

export const accountState = ref<AccountState>('loading')
export const accountName = ref('')
export const startupError = ref('')

/** Un compte déjà ouvert sur cet appareil démarre tout de suite, même sans réseau. */
export async function openApp(): Promise<void> {
  accountState.value = 'loading'
  const local = await readAccount()
  if (local) {
    await loadRecords()
    enter(local.name)
    return
  }
  try {
    const status = await callApi<AccountStatus>('GET', '/account')
    if (status.account) await signIn(status.account)
    else accountState.value = status.hasAccount ? 'signed-out' : 'setup'
  } catch (error) {
    startupError.value = errorMessage(error)
    accountState.value = 'unreachable'
  }
}

function enter(name: string): void {
  accountName.value = name
  accountState.value = 'signed-in'
  startSync(() => {
    accountState.value = 'signed-out'
  })
  // Sans cette demande, le navigateur peut effacer les données s'il manque de place.
  void navigator.storage?.persist?.()
}

async function signIn(account: LocalAccount): Promise<void> {
  const local = await readAccount()
  if (local && local.id !== account.id) {
    await clearLocalData()
    forgetRecords()
  }
  await saveAccount(account)
  await loadRecords()
  enter(account.name)
}

async function signInWith(path: string, body: unknown): Promise<void> {
  const status = await callApi<AccountStatus>('POST', path, body)
  await signIn(status.account!)
}

export const createAccount = (body: { setupCode: string; name: string; password: string }) =>
  signInWith('/setup', body)
export const logIn = (password: string) => signInWith('/login', { password })
export const changePassword = (currentPassword: string, newPassword: string) =>
  signInWith('/password', { currentPassword, newPassword })

async function leave(next: AccountState): Promise<void> {
  stopSync()
  await clearLocalData()
  forgetRecords()
  accountState.value = next
}

/** Envoie d'abord ce qui reste, puis retire les données de cet appareil. */
export async function logOut(): Promise<void> {
  await syncNow()
  if (dirtyCount.value) throw new ApiError(0, 'Des saisies ne sont pas encore envoyées. Réessaie avec du réseau.')
  await callApi('POST', '/logout')
  await leave('signed-out')
}

export async function deleteAccount(password: string): Promise<void> {
  await callApi('DELETE', '/account', { password })
  await leave('setup')
}

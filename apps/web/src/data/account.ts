import type { Account, AccountStatus } from '@forme/shared'
import { ref } from 'vue'
import { ApiError, callApi, errorMessage } from './api'
import { clearLocalData, readAccount, saveAccount } from './localDatabase'
import { dirtyCount, forgetRecords, loadRecords } from './records'
import { startSync, stopSync, syncNow } from './sync'

export type AccountState = 'loading' | 'signed-out' | 'signed-in' | 'unreachable'

export const accountState = ref<AccountState>('loading')
export const accountName = ref('')
export const accountEmail = ref<string | null>(null)
export const startupError = ref('')

// Les onglets partagent les données de l'appareil : quand le compte change, les autres repartent de zéro.
const accountChanges = new BroadcastChannel('forme-account')
accountChanges.onmessage = () => location.reload()

/** Un compte déjà ouvert sur cet appareil démarre tout de suite, même sans réseau. */
export async function openApp(): Promise<void> {
  accountState.value = 'loading'
  const local = await readAccount()
  if (local) {
    await loadRecords()
    enter(local)
    return
  }
  try {
    const status = await callApi<AccountStatus>('GET', '/account')
    if (status.account) await signIn(status.account)
    else accountState.value = 'signed-out'
  } catch (error) {
    startupError.value = errorMessage(error)
    accountState.value = 'unreachable'
  }
}

function enter(account: Account): void {
  accountName.value = account.name
  accountEmail.value = account.email
  accountState.value = 'signed-in'
  startSync(account.id, () => {
    accountState.value = 'signed-out'
  })
  // Sans cette demande, le navigateur peut effacer les données s'il manque de place.
  void navigator.storage?.persist?.()
}

const LOSS_WARNING =
  'Cet appareil garde des saisies non envoyées d’un autre compte. Continuer les efface.'

async function signIn(account: Account): Promise<void> {
  const local = await readAccount()
  const isOtherAccount = local !== null && local.id !== account.id
  if (isOtherAccount) {
    if (dirtyCount.value && !window.confirm(LOSS_WARNING)) {
      await callApi('POST', '/logout')
      throw new ApiError(0, 'Connecte-toi d’abord avec le compte précédent pour envoyer ses saisies.')
    }
    await clearLocalData()
    forgetRecords()
  }
  await saveAccount(account)
  await loadRecords()
  if (local?.id !== account.id) accountChanges.postMessage(null)
  enter(account)
}

async function signInWith(path: string, body: unknown): Promise<void> {
  const status = await callApi<AccountStatus>('POST', path, body)
  await signIn(status.account!)
}

export const createAccount = (body: { email: string; name: string; password: string }) =>
  signInWith('/signup', body)
export const logIn = (email: string, password: string) =>
  signInWith('/login', { email, password })
export const changePassword = (currentPassword: string, newPassword: string) =>
  signInWith('/password', { currentPassword, newPassword })

async function leave(): Promise<void> {
  stopSync()
  await clearLocalData()
  forgetRecords()
  accountChanges.postMessage(null)
  accountState.value = 'signed-out'
}

/** Envoie d'abord ce qui reste, puis retire les données de cet appareil. */
export async function logOut(): Promise<void> {
  await syncNow()
  if (dirtyCount.value) throw new ApiError(0, 'Des saisies ne sont pas encore envoyées. Réessaie avec du réseau.')
  await callApi('POST', '/logout')
  await leave()
}

export async function deleteAccount(password: string): Promise<void> {
  await callApi('DELETE', '/account', { password })
  await leave()
}

<script setup lang="ts">
import { EXPORT_FORMAT, exportSchema, MIN_PASSWORD_LENGTH } from '@forme/shared'
import { computed, ref } from 'vue'
import { today } from '@/composables/useToday'
import { accountEmail, changePassword, deleteAccount, logOut } from '@/data/account'
import { errorMessage } from '@/data/api'
import { dirtyCount, exportRecords, importRecords } from '@/data/records'
import { lastSyncAt, syncNow, syncState } from '@/data/sync'
import { plural } from '@/domain/format'

type OpenForm = 'password' | 'delete' | null
type MessageSection = 'account' | 'data'

const openForm = ref<OpenForm>(null)
const currentPassword = ref('')
const newPassword = ref('')
const message = ref('')
const messageSection = ref<MessageSection>('account')
const isBusy = ref(false)

const syncText = computed(() => {
  const waiting = dirtyCount.value
    ? `${plural(dirtyCount.value, 'saisie')} en attente d’envoi. `
    : ''
  if (syncState.value === 'running') return `${waiting}Synchronisation…`
  if (syncState.value === 'offline') return `${waiting}Hors ligne : tout est gardé sur cet appareil.`
  if (syncState.value === 'failed') {
    return `${waiting}Le serveur a refusé l’envoi. Exporte tes données, puis recharge l’app.`
  }
  const time = lastSyncAt.value?.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  return waiting + (time ? `Synchronisé à ${time}.` : 'Pas encore synchronisé.')
})

async function run(section: MessageSection, task: () => Promise<string | void>) {
  if (isBusy.value) return
  messageSection.value = section
  isBusy.value = true
  message.value = ''
  try {
    message.value = (await task()) ?? ''
  } catch (error) {
    message.value = errorMessage(error)
  } finally {
    isBusy.value = false
  }
}

function toggle(form: OpenForm) {
  openForm.value = openForm.value === form ? null : form
  currentPassword.value = ''
  newPassword.value = ''
  message.value = ''
}

function download() {
  const content = {
    format: EXPORT_FORMAT,
    version: 1,
    exportedAt: new Date().toISOString(),
    records: exportRecords(),
  }
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(content, null, 1)], { type: 'application/json' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = `forme-${today.value}.json`
  link.click()
  URL.revokeObjectURL(url)
}

async function handleImport(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  await run('data', async () => {
    let content: unknown
    try {
      content = JSON.parse(await file.text())
    } catch {
      return 'Ce fichier n’est pas lisible. Choisis un export de Forme.'
    }
    const parsed = exportSchema.safeParse(content)
    if (!parsed.success) return 'Ce fichier ne vient pas de Forme, ou il est abîmé. Rien n’a changé.'
    await importRecords(parsed.data.records)
    return `${plural(parsed.data.records.length, 'donnée importée', 'données importées')}.`
  })
}

const submitPassword = () =>
  run('account', async () => {
    await changePassword(currentPassword.value, newPassword.value)
    openForm.value = null
    return 'Mot de passe changé. Tes autres appareils sont déconnectés.'
  })
const submitDeletion = () => run('account', () => deleteAccount(currentPassword.value))
</script>

<template>
  <section class="stack">
    <h2 class="section-title">Ton compte</h2>
    <p v-if="accountEmail" class="note email">{{ accountEmail }}</p>
    <div class="columns two">
      <button
        type="button"
        class="button compact"
        :aria-expanded="openForm === 'password'"
        @click="toggle('password')"
      >
        Mot de passe
      </button>
      <button type="button" class="button compact" :disabled="isBusy" @click="run('account', logOut)">
        Me déconnecter
      </button>
    </div>
    <form v-if="openForm === 'password'" class="stack" @submit.prevent="submitPassword">
      <label class="field">
        Mot de passe actuel
        <input
          v-model="currentPassword"
          class="input"
          type="password"
          autocomplete="current-password"
          required
        />
      </label>
      <label class="field">
        Nouveau mot de passe
        <input
          v-model="newPassword"
          class="input"
          type="password"
          autocomplete="new-password"
          :minlength="MIN_PASSWORD_LENGTH"
          required
        />
        <span class="muted">{{ MIN_PASSWORD_LENGTH }} caractères au moins</span>
      </label>
      <button type="submit" class="button primary" :disabled="isBusy">
        Changer le mot de passe
      </button>
    </form>
    <button
      type="button"
      class="link-button"
      :aria-expanded="openForm === 'delete'"
      @click="toggle('delete')"
    >
      Supprimer mon compte et mes données
    </button>
    <form v-if="openForm === 'delete'" class="stack info" @submit.prevent="submitDeletion">
      <p>
        Tout est effacé du serveur et de cet appareil, sans retour possible. Exporte tes données
        avant si tu veux les garder.
      </p>
      <label class="field">
        Mot de passe
        <input
          v-model="currentPassword"
          class="input plain"
          type="password"
          autocomplete="current-password"
          required
        />
      </label>
      <button type="submit" class="button primary" :disabled="isBusy">
        Supprimer définitivement
      </button>
    </form>
    <p v-if="message && messageSection === 'account'" class="error" role="alert">{{ message }}</p>
  </section>
  <section class="stack">
    <h2 class="section-title">Tes données</h2>
    <p class="note" role="status">{{ syncText }}</p>
    <div class="columns two">
      <button type="button" class="button compact" @click="syncNow">Synchroniser</button>
      <button type="button" class="button compact" @click="download">Exporter</button>
    </div>
    <label class="button compact file">
      Importer un export
      <input
        type="file"
        accept="application/json,.json"
        class="sr-only"
        :disabled="isBusy"
        @change="handleImport"
      />
    </label>
    <p class="small">
      L’import ajoute les données du fichier et remplace celles qui portent la même date.
    </p>
    <p v-if="message && messageSection === 'data'" class="error" role="alert">{{ message }}</p>
  </section>
  <section class="stack small">
    <h2 class="section-title">Sources</h2>
    <p>
      Aliments : Anses. 2025. Table de composition nutritionnelle des aliments Ciqual 2025,
      <a href="https://doi.org/10.57745/RDMHWY" rel="noopener">doi:10.57745/RDMHWY</a>, Licence
      Ouverte Etalab 2.0. Skyr et whey : valeurs moyennes.
    </p>
    <p>
      Produits scannés :
      <a href="https://fr.openfoodfacts.org" rel="noopener">Open Food Facts</a>, licence ODbL.
    </p>
    <p>
      Dessins : Everkinetic, Workout Guide (Bryl Lim), CC BY-SA 4.0. Silhouette :
      react-native-body-highlighter, Hicham El Abbassi, MIT. Police Lexend, SIL OFL.
    </p>
  </section>
</template>

<style scoped>
.email {
  overflow-wrap: anywhere;
}
.file {
  display: grid;
  place-items: center;
  cursor: pointer;
}
.file:focus-within {
  outline: 3px solid var(--charbon);
  outline-offset: 2px;
}
.plain {
  background: var(--blanc);
}
.small .section-title {
  color: var(--charbon);
}
</style>

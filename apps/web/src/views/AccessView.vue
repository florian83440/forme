<script setup lang="ts">
import { MIN_PASSWORD_LENGTH } from '@forme/shared'
import { computed, ref } from 'vue'
import {
  accountState,
  createAccount,
  logIn,
  openApp,
  startupError,
} from '@/data/account'
import { errorMessage } from '@/data/api'

const setupCode = ref('')
const name = ref('')
const password = ref('')
const problem = ref('')
const isBusy = ref(false)

const isSetup = computed(() => accountState.value === 'setup')

async function submit() {
  if (isBusy.value) return
  isBusy.value = true
  problem.value = ''
  try {
    if (isSetup.value) {
      await createAccount({
        setupCode: setupCode.value.trim(),
        name: name.value.trim(),
        password: password.value,
      })
    } else await logIn(password.value)
  } catch (error) {
    problem.value = errorMessage(error)
  } finally {
    isBusy.value = false
  }
}
</script>

<template>
  <main>
    <div class="box">
      <h1 class="page-title">Forme</h1>
      <p v-if="accountState === 'loading'" role="status">Ouverture…</p>
      <template v-else-if="accountState === 'unreachable'">
        <p role="alert">{{ startupError }}</p>
        <button type="button" class="button primary main" @click="openApp">Réessayer</button>
      </template>
      <form v-else class="stack form" @submit.prevent="submit">
        <p>
          {{
            isSetup
              ? 'Crée ton compte. Il n’y en aura qu’un : tes données restent à toi seul.'
              : 'Entre ton mot de passe pour retrouver tes données.'
          }}
        </p>
        <template v-if="isSetup">
          <label class="field">
            Code d’installation
            <input v-model="setupCode" class="input" type="password" autocomplete="off" required />
            <span class="muted">La valeur de SETUP_CODE sur ton serveur</span>
          </label>
          <label class="field">
            Prénom
            <input
              v-model="name"
              class="input"
              autocomplete="given-name"
              maxlength="50"
              required
            />
          </label>
        </template>
        <label class="field">
          Mot de passe
          <input
            v-model="password"
            class="input"
            type="password"
            :autocomplete="isSetup ? 'new-password' : 'current-password'"
            :minlength="isSetup ? MIN_PASSWORD_LENGTH : undefined"
            required
          />
          <span v-if="isSetup" class="muted">{{ MIN_PASSWORD_LENGTH }} caractères au moins</span>
        </label>
        <p v-if="problem" class="error" role="alert">{{ problem }}</p>
        <button type="submit" class="button primary main" :disabled="isBusy">
          {{ isSetup ? 'Créer mon compte' : 'Me connecter' }}
        </button>
      </form>
    </div>
  </main>
</template>

<style scoped>
main {
  height: 100%;
  overflow-y: auto;
  padding: max(26px, env(safe-area-inset-top)) var(--marge) 24px;
  background: var(--nutrition);
  display: grid;
}
.box {
  width: 100%;
  max-width: 400px;
  margin: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.form {
  gap: 16px;
}
.input {
  background: var(--blanc);
}
.muted {
  color: var(--charbon);
  font-weight: 400;
}
</style>

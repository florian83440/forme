<script setup lang="ts">
import { MIN_PASSWORD_LENGTH } from '@forme/shared'
import { ref } from 'vue'
import { accountState, createAccount, logIn, openApp, startupError } from '@/data/account'
import { errorMessage } from '@/data/api'

const isSignUp = ref(false)
const email = ref('')
const name = ref('')
const password = ref('')
const isPasswordVisible = ref(false)
const problem = ref('')
const isBusy = ref(false)

async function handleSubmit() {
  if (isBusy.value) return
  isBusy.value = true
  problem.value = ''
  try {
    if (isSignUp.value) {
      await createAccount({ email: email.value, name: name.value, password: password.value })
    } else await logIn(email.value, password.value)
  } catch (error) {
    problem.value = errorMessage(error)
  } finally {
    isBusy.value = false
  }
}

function switchForm() {
  isSignUp.value = !isSignUp.value
  problem.value = ''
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
      <form v-else class="stack form" @submit.prevent="handleSubmit">
        <h2 class="section-title">{{ isSignUp ? 'Crée ton compte' : 'Connecte-toi' }}</h2>
        <label class="field">
          E-mail
          <input
            v-model="email"
            class="input"
            type="email"
            autocomplete="username"
            maxlength="254"
            required
          />
        </label>
        <label v-if="isSignUp" class="field">
          Prénom
          <input v-model="name" class="input" autocomplete="given-name" maxlength="50" required />
        </label>
        <div class="stack password">
          <label class="field">
            Mot de passe
            <input
              v-model="password"
              class="input"
              :type="isPasswordVisible ? 'text' : 'password'"
              :autocomplete="isSignUp ? 'new-password' : 'current-password'"
              :minlength="isSignUp ? MIN_PASSWORD_LENGTH : undefined"
              maxlength="200"
              :aria-describedby="isSignUp ? 'password-help' : undefined"
              required
            />
          </label>
          <p v-if="isSignUp" id="password-help" class="muted">
            {{ MIN_PASSWORD_LENGTH }} caractères au moins. Garde-le bien : l’app n’envoie pas d’e-mail
            pour le retrouver.
          </p>
          <label class="visibility">
            <input v-model="isPasswordVisible" type="checkbox" />
            Afficher le mot de passe
          </label>
        </div>
        <p v-if="problem" class="error" role="alert">{{ problem }}</p>
        <button type="submit" class="button primary main" :disabled="isBusy">
          {{ isSignUp ? 'Créer mon compte' : 'Me connecter' }}
        </button>
        <button type="button" class="link-button" :disabled="isBusy" @click="switchForm">
          {{ isSignUp ? 'J’ai déjà un compte' : 'Créer un compte' }}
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
.password {
  gap: 4px;
}
.visibility {
  min-height: 44px;
  display: flex;
  align-items: center;
  gap: 8px;
}
.visibility input {
  width: 20px;
  height: 20px;
  accent-color: var(--charbon);
}
.muted {
  color: var(--charbon);
  font-weight: 400;
}
</style>

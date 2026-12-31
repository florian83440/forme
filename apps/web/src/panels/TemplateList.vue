<script setup lang="ts">
import { MAX_TEMPLATE_NAME_LENGTH } from '@forme/shared'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { createTemplate, templateNameError, templates } from '@/composables/useTemplates'
import { describeExercises } from '@/domain/sessionText'

const router = useRouter()
const name = ref('')
const error = ref('')
const isSaving = ref(false)

async function handleSubmit() {
  if (isSaving.value) return
  error.value = templateNameError(name.value, null)
  if (error.value) return
  isSaving.value = true
  try {
    await router.push(`/seance/types/${await createTemplate(name.value.trim())}`)
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <div class="scroll">
    <div class="content">
      <h1 class="page-title">Tes séances types</h1>
      <p v-if="!templates.length" class="info">
        Prépare tes séances à l’avance. Le jour venu, un geste suffit pour démarrer avec tes
        exercices, tes séries et tes poids.
      </p>
      <ul v-else>
        <li v-for="template in templates" :key="template.id">
          <RouterLink
            :to="`/seance/types/${template.id}`"
            class="list-row"
            :aria-label="`Modifier, ${template.name}`"
          >
            <span class="texts">
              <strong>{{ template.name }}</strong>
              <span class="muted">{{ describeExercises(template.exercises) }}</span>
            </span>
            <span class="edit">Modifier</span>
          </RouterLink>
        </li>
      </ul>
      <form class="stack" novalidate @submit.prevent="handleSubmit">
        <label class="field">
          Nouvelle séance type
          <input
            v-model="name"
            class="input"
            autocomplete="off"
            placeholder="Haut du corps"
            :maxlength="MAX_TEMPLATE_NAME_LENGTH"
            :aria-invalid="error !== ''"
            aria-describedby="template-name-error"
            @input="error = ''"
          />
        </label>
        <p v-if="error" id="template-name-error" class="error" role="alert">{{ error }}</p>
        <button type="submit" class="button primary" :disabled="isSaving">
          Créer la séance type
        </button>
      </form>
    </div>
  </div>
</template>

<style scoped>
a {
  text-decoration: none;
}
.edit {
  flex: none;
  font-size: 15px;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
}
@media (min-width: 1180px) {
  .content {
    max-width: 624px;
  }
}
</style>

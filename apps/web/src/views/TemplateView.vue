<script setup lang="ts">
import { MAX_TEMPLATE_NAME_LENGTH } from '@forme/shared'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ExerciseListEditor from '@/components/ExerciseListEditor.vue'
import ScreenHeader from '@/components/ScreenHeader.vue'
import {
  removeTemplate,
  templateNameError,
  templates,
  updateTemplate,
} from '@/composables/useTemplates'
import { gymSession, startFromTemplate } from '@/composables/useTraining'

const LIST_PATH = '/seance/types'

const route = useRoute()
const router = useRouter()
const template = computed(() => templates.value.find(({ id }) => id === route.params.id) ?? null)

const name = ref('')
const nameError = ref('')
const isConfirmingRemoval = ref(false)
watch(
  () => template.value?.name,
  (savedName) => {
    name.value = savedName ?? ''
    nameError.value = ''
  },
  { immediate: true },
)

const isGymBusy = computed(() => Boolean(gymSession.value?.exercises.length))
const startLabel = computed(() => {
  if (!template.value?.exercises.length) return 'Ajoute un premier exercice'
  return isGymBusy.value ? 'Une séance est déjà en cours' : 'Démarrer cette séance'
})

async function handleRename() {
  if (!template.value) return
  nameError.value = templateNameError(name.value, template.value.id)
  if (!nameError.value) await updateTemplate(template.value.id, { name: name.value.trim() })
}
async function handleRemove() {
  if (!template.value) return
  if (!isConfirmingRemoval.value) {
    isConfirmingRemoval.value = true
    return
  }
  await removeTemplate(template.value.id)
  await router.push(LIST_PATH)
}
async function handleStart() {
  if (!template.value) return
  await startFromTemplate(template.value.exercises)
  await router.push('/seance')
}
</script>

<template>
  <div class="screen">
    <ScreenHeader
      :title="template?.name ?? 'Séance type'"
      tone="sport"
      is-main
      has-back
      @back="router.push(LIST_PATH)"
    />
    <div v-if="!template" class="scroll content">
      <p class="info">Cette séance type n’existe plus. Reviens à la liste pour en choisir une.</p>
    </div>
    <template v-else>
      <div class="scroll content">
        <div class="stack">
          <label class="field">
            Nom
            <input
              v-model="name"
              class="input"
              autocomplete="off"
              :maxlength="MAX_TEMPLATE_NAME_LENGTH"
              :aria-invalid="nameError !== ''"
              aria-describedby="template-name-error"
              @change="handleRename"
            />
          </label>
          <p v-if="nameError" id="template-name-error" class="error" role="alert">
            {{ nameError }}
          </p>
        </div>
        <ExerciseListEditor
          :exercises="template.exercises"
          :has-done-sets="false"
          @change="updateTemplate(template.id, { exercises: $event })"
        />
        <p class="small">
          Tes changements s’enregistrent tout seuls. Tes séances déjà faites ne changent pas.
        </p>
        <button type="button" class="link-button" @click="handleRemove">
          {{ isConfirmingRemoval ? 'Confirmer la suppression' : 'Supprimer cette séance type' }}
        </button>
      </div>
      <div class="footer">
        <button
          type="button"
          class="button primary main"
          :disabled="!template.exercises.length || isGymBusy"
          @click="handleStart"
        >
          {{ startLabel }}
        </button>
      </div>
    </template>
  </div>
</template>

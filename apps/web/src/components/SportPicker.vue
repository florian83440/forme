<script setup lang="ts">
import { nextTick, ref, useTemplateRef, watch } from 'vue'
import { activeSports, allSports, toggleSport } from '@/composables/useSports'
import AppIcon from './AppIcon.vue'
import SportForm from './SportForm.vue'

/** undefined : fermé. null : nouveau sport. Sinon, l'id du sport à modifier. */
const editedId = ref<string | null>()
/** L'écran qui l'entoure peut attendre la fin de la modification pour continuer. */
const isEditing = defineModel<boolean>('isEditing', { default: false })
watch(editedId, (id) => {
  isEditing.value = id !== undefined
})
const addButton = useTemplateRef('addButton')

async function closeForm() {
  editedId.value = undefined
  await nextTick()
  addButton.value?.focus()
}
</script>

<template>
  <div class="stack">
    <div class="sports" role="group" aria-label="Choisis tes sports">
      <button
        v-for="sport in allSports"
        :key="sport.id"
        type="button"
        class="option"
        :aria-pressed="sport.isActive"
        @click="toggleSport(sport)"
      >
        <AppIcon v-if="sport.isActive" name="check" :size="18" :stroke="2.6" />
        {{ sport.name }}
      </button>
    </div>
    <SportForm v-if="editedId !== undefined" :key="editedId ?? ''" :sport-id="editedId" @close="closeForm" />
    <template v-else>
      <button ref="addButton" type="button" class="button compact" @click="editedId = null">
        Créer un autre sport
      </button>
      <div v-if="activeSports.length" class="edits">
        <span class="muted">Renommer ou régler :</span>
        <button
          v-for="sport in activeSports"
          :key="sport.id"
          type="button"
          class="link-button"
          :aria-label="`Modifier ${sport.name}`"
          @click="editedId = sport.id"
        >
          {{ sport.name }}
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.sports {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.option {
  padding: 0 14px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.edits {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 14px;
}
</style>

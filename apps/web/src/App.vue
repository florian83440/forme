<script setup lang="ts">
import { watch } from 'vue'
import GuidedTour from './components/GuidedTour.vue'
import MainNavigation from './components/MainNavigation.vue'
import { isWide } from './composables/useLayout'
import {
  editorDate,
  editorDraft,
  editorSlot,
  existingMeal,
  isPlanning,
  prepareMeal,
} from './composables/useMealEditor'
import { today } from './composables/useToday'
import { isSetupComplete, isSetupOpen, openSetup } from './composables/useSetup'
import { isTourOpen, startTourIfUnseen } from './composables/useTour'
import { gymSession } from './composables/useTraining'
import { accountState } from './data/account'
import { lastSyncAt } from './data/sync'
import { isDraftEmpty } from './domain/nutrition'
import AccessView from './views/AccessView.vue'
import SetupView from './views/SetupView.vue'

function prepareIfUntouched() {
  if (!isPlanning.value && isDraftEmpty(editorDraft.value)) prepareMeal()
}
watch([accountState, today], prepareIfUntouched, { immediate: true })
// Un repas noté sur un autre appareil vient d'arriver : on propose le suivant.
watch([existingMeal, editorSlot, editorDate], ([meal, slot, date], [, oldSlot, oldDate]) => {
  if (meal && slot === oldSlot && date === oldDate) prepareIfUntouched()
})
// La première synchronisation dit ce qui a déjà été rempli ou vu sur un autre appareil.
watch(lastSyncAt, (syncedAt, previous) => {
  if (!syncedAt || previous) return
  if (isSetupComplete.value) startTourIfUnseen()
  else openSetup()
})
function handleSetupClose() {
  isSetupOpen.value = false
  startTourIfUnseen()
}
watch(accountState, (state) => {
  if (state === 'signed-in') return
  isSetupOpen.value = false
  isTourOpen.value = false
})
</script>

<template>
  <AccessView v-if="accountState !== 'signed-in'" />
  <SetupView v-else-if="isSetupOpen" @close="handleSetupClose" />
  <div v-else class="shell" :class="{ wide: isWide }">
    <template v-if="isWide">
      <MainNavigation />
      <main class="page"><RouterView name="page" /></main>
      <aside
        v-if="$route.matched[0]?.components?.panel && ($route.meta.section !== 'gym' || gymSession)"
        class="panel"
        aria-label="Saisie"
      >
        <RouterView name="panel" />
      </aside>
    </template>
    <template v-else>
      <main class="page"><RouterView /></main>
      <MainNavigation />
    </template>
    <GuidedTour v-if="isTourOpen" />
  </div>
</template>

<style scoped>
.shell {
  height: 100%;
  max-width: 480px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.shell.wide {
  max-width: none;
  flex-direction: row;
}
.page,
.panel {
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.panel {
  flex: none;
  width: 400px;
  border-left: 1px solid var(--ligne);
}
@media (max-width: 1400px) {
  .panel {
    width: 340px;
  }
}
</style>

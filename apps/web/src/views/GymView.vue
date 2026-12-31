<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SegmentedControl from '@/components/SegmentedControl.vue'
import LiveSession from '@/panels/LiveSession.vue'
import TemplateList from '@/panels/TemplateList.vue'

const TABS = [
  { value: 'gym', label: 'En cours' },
  { value: 'templates', label: 'Séances types' },
] as const
type Tab = (typeof TABS)[number]['value']

const route = useRoute()
const router = useRouter()
const tab = computed<Tab>({
  // Sur ordinateur, la liste d'exercices s'ouvre à côté de la séance en cours.
  get: () => (route.name === 'templates' ? 'templates' : 'gym'),
  set: (name) => void router.replace({ name }),
})
</script>

<template>
  <div class="screen">
    <div class="tabs">
      <SegmentedControl v-model="tab" :options="TABS" label="Vue" look="on-sport" />
    </div>
    <TemplateList v-if="tab === 'templates'" />
    <LiveSession v-else />
  </div>
</template>

<style scoped>
.tabs {
  flex: none;
  padding: max(16px, env(safe-area-inset-top)) var(--marge) 16px;
  background: var(--sport);
  color: var(--sport-texte);
}
@media (min-width: 1180px) {
  .tabs {
    padding-left: 32px;
    padding-right: 32px;
  }
}
</style>

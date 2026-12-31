<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ScreenHeader from '@/components/ScreenHeader.vue'
import SegmentedControl from '@/components/SegmentedControl.vue'
import { isWide } from '@/composables/useLayout'
import AccountSection from '@/panels/AccountSection.vue'
import ProfileSection from '@/panels/ProfileSection.vue'

const TABS = [
  { value: 'account', label: 'Compte' },
  { value: 'profile', label: 'Profil et objectifs' },
] as const
type Tab = (typeof TABS)[number]['value']

const route = useRoute()
const router = useRouter()
const goBack = () => (window.history.state?.back ? router.back() : router.push('/'))
const tab = computed<Tab>({
  get: () => route.name as Tab,
  set: (name) => void router.replace({ name }),
})
</script>

<template>
  <div class="screen">
    <header v-if="isWide" class="wide">
      <h1 class="page-title">Mon compte</h1>
      <SegmentedControl v-model="tab" :options="TABS" label="Vue" />
    </header>
    <ScreenHeader v-else title="Mon compte" tone="nutrition" has-back @back="goBack">
      <SegmentedControl v-model="tab" :options="TABS" label="Vue" />
    </ScreenHeader>
    <!-- La clé remet le défilement en haut à chaque changement d'onglet. -->
    <div :key="tab" class="scroll">
      <div v-if="tab === 'profile'" class="content"><ProfileSection /></div>
      <div v-else class="content account"><AccountSection /></div>
    </div>
  </div>
</template>

<style scoped>
.wide {
  padding: 26px 32px 18px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.account {
  gap: 32px;
}
@media (min-width: 1180px) {
  .wide,
  .content {
    max-width: 624px;
  }
}
</style>

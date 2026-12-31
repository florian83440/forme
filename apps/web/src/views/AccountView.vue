<script setup lang="ts">
import { useRouter } from 'vue-router'
import ScreenHeader from '@/components/ScreenHeader.vue'
import { isWide } from '@/composables/useLayout'
import AccountSection from '@/panels/AccountSection.vue'

const router = useRouter()
const goBack = () => (window.history.state?.back ? router.back() : router.push('/'))
</script>

<template>
  <div class="screen">
    <header v-if="isWide"><h1 class="page-title">Mon compte</h1></header>
    <ScreenHeader v-else title="Mon compte" tone="nutrition" has-back @back="goBack" />
    <div class="scroll">
      <div class="content account"><AccountSection /></div>
    </div>
  </div>
</template>

<style scoped>
header {
  padding: 26px 32px 18px;
}
.account {
  gap: 32px;
}
@media (min-width: 1180px) {
  .account {
    max-width: 624px;
  }
}
</style>

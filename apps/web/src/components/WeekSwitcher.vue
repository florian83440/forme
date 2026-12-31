<script setup lang="ts">
import { computed } from 'vue'
import { shownMonday, weekOffset } from '@/composables/useTraining'
import { formatShortDate } from '@/domain/dates'
import AppIcon from './AppIcon.vue'

const RELATIVE_NAMES: Record<number, string> = {
  [-1]: 'Semaine passée',
  0: 'Cette semaine',
  1: 'Semaine prochaine',
}
const label = computed(
  () => RELATIVE_NAMES[weekOffset.value] ?? `Semaine du ${formatShortDate(shownMonday.value)}`,
)
</script>

<template>
  <div class="between">
    <button type="button" aria-label="Semaine précédente" @click="weekOffset--">
      <AppIcon name="back" />
    </button>
    <strong aria-live="polite">{{ label }}</strong>
    <button type="button" aria-label="Semaine suivante" @click="weekOffset++">
      <AppIcon name="next" />
    </button>
  </div>
</template>

<style scoped>
button {
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
}
strong {
  font-weight: 600;
}
</style>

<script setup lang="ts">
import { onBeforeUnmount } from 'vue'
import {
  FATIGUE_LEGEND,
  formText,
  formTitle,
  hasSessions,
  resetShownDay,
  shownDate,
} from '@/composables/useFitness'
import ColorLegend from './ColorLegend.vue'
import FitnessChart from './FitnessChart.vue'
import FitnessStats from './FitnessStats.vue'

defineProps<{ height: number }>()
onBeforeUnmount(resetShownDay)
</script>

<template>
  <section class="stack fitness" data-tour="fitness">
    <div class="heading">
      <div class="stack tight">
        <h2 class="section-title">{{ formTitle }}</h2>
        <p class="muted">{{ formText }}</p>
      </div>
      <FitnessStats v-if="hasSessions" />
    </div>
    <template v-if="hasSessions">
      <FitnessChart :height="height" is-interactive />
      <ColorLegend :items="FATIGUE_LEGEND" />
      <p class="muted">
        <strong>{{ shownDate }}</strong>. Glisse sur le graphique pour changer de jour. En
        pointillé : si tu suis ton programme.
      </p>
    </template>
  </section>
</template>

<style scoped>
.fitness {
  gap: 12px;
}
.heading {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
p strong {
  color: var(--charbon);
}
@media (min-width: 1180px) {
  .heading {
    flex-direction: row;
    justify-content: space-between;
    gap: 24px;
  }
}
</style>

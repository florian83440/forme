<script setup lang="ts">
import {
  bodyLegend,
  bodyMode,
  bodyTitle,
  includesPlanned,
  zoneDetail,
} from '@/composables/useBody'
import BodyMap from './BodyMap.vue'
import ColorLegend from './ColorLegend.vue'
import SegmentedControl from './SegmentedControl.vue'
import ZoneList from './ZoneList.vue'

defineProps<{ height: number }>()

const MODES = [
  { value: 'fatigue', label: 'Fatigue' },
  { value: 'load', label: 'Charge' },
] as const
</script>

<template>
  <section class="stack body">
    <div class="between">
      <h2 class="section-title">{{ bodyTitle }}</h2>
      <SegmentedControl v-model="bodyMode" :options="MODES" label="Vue du corps" look="sport" />
    </div>
    <BodyMap :height="height" />
    <ColorLegend :items="bodyLegend" />
    <p class="info" aria-live="polite">
      <strong>{{ zoneDetail.name }}</strong> : {{ zoneDetail.text }}
    </p>
    <ZoneList />
    <button
      type="button"
      class="button"
      :aria-pressed="includesPlanned"
      @click="includesPlanned = !includesPlanned"
    >
      {{ includesPlanned ? 'Voir seulement les séances faites' : 'Ajouter les séances prévues' }}
    </button>
    <p class="small">
      Estimation à partir de la durée et du ressenti de tes séances. Silhouette :
      react-native-body-highlighter, Hicham El Abbassi, licence MIT.
    </p>
  </section>
</template>

<style scoped>
.body {
  gap: 12px;
}
</style>

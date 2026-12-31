<script setup lang="ts">
import type { ZoneId } from '@forme/shared'
import silhouette from '@root/donnees/silhouette.json'
import { bodyDescription, bodyZones, selectedZone } from '@/composables/useBody'

// Silhouette : react-native-body-highlighter, Hicham El Abbassi, licence MIT.
defineProps<{ height: number }>()

const colorOf = (zone: string) => bodyZones.value.find(({ id }) => id === zone)?.color
const select = (zone: string) => {
  selectedZone.value = zone as ZoneId
}
</script>

<template>
  <!-- Au clavier, les mêmes zones se choisissent avec les boutons de ZoneList. -->
  <svg
    :viewBox="silhouette.viewBox"
    role="img"
    :aria-label="bodyDescription"
    :style="{ height: `${height}px` }"
  >
    <path
      v-for="(shape, index) in silhouette.base"
      :key="`base-${index}`"
      :d="shape.d"
      :class="index % 2 ? 'detail' : 'skin'"
    />
    <path
      v-for="(shape, index) in silhouette.zones"
      :key="`zone-${index}`"
      class="zone"
      :d="shape.d"
      :fill="colorOf(shape.zone)"
      :stroke="colorOf(shape.zone)"
      @click="select(shape.zone)"
    />
  </svg>
</template>

<style scoped>
svg {
  display: block;
  width: 100%;
}
.skin {
  fill: var(--silhouette-peau);
}
.detail {
  fill: var(--silhouette-contour);
  stroke: var(--silhouette-contour);
  stroke-width: 4;
}
.zone {
  stroke-width: 7;
  stroke-linejoin: round;
  cursor: pointer;
  transition: fill 0.3s;
}
</style>

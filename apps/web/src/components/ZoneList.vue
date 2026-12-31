<script setup lang="ts">
import { bodyZones, selectedZone } from '@/composables/useBody'
import ProgressBar from './ProgressBar.vue'
</script>

<template>
  <div class="columns two zones" role="group" aria-label="Zones du corps">
    <button
      v-for="zone in bodyZones"
      :key="zone.id"
      type="button"
      :aria-pressed="zone.id === selectedZone"
      @click="selectedZone = zone.id"
    >
      <span class="between">
        <span>{{ zone.name }}</span><span>{{ zone.value }}</span>
      </span>
      <ProgressBar :percent="zone.percent" :color="zone.color" />
    </button>
  </div>
</template>

<style scoped>
.zones {
  gap: 4px 20px;
}
button {
  min-height: 50px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 6px;
  text-align: left;
  font-size: 15px;
  font-weight: 500;
}
button[aria-pressed='true'] {
  font-weight: 600;
}
</style>

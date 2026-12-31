<script setup lang="ts">
defineProps<{ percent: number; color: string; track?: string }>()
</script>

<template>
  <span class="track" :style="{ background: track ?? 'var(--fond-doux)' }">
    <span :style="{ width: `${Math.max(0, Math.min(100, percent))}%`, background: color }" />
  </span>
</template>

<style scoped>
.track,
.track > span {
  display: block;
  height: 8px;
  border-radius: var(--rayon-jauge);
}
.track {
  overflow: hidden;
}
.track > span {
  transition: width 0.4s;
}
</style>

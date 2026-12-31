<script setup lang="ts">
const PATHS = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  plus: 'M12 5v14M5 12h14',
  sport: 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12',
  bars: 'M5 20v-6M12 20V4M19 20v-9',
  calendar: 'M4 6h16v14H4zM4 11h16M8.5 3v5M15.5 3v5',
  trend: 'M3 17l5-6 4 3 8-9M15 5h5v5',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  person: 'M12 4a4 4 0 1 1 0 8a4 4 0 1 1 0-8M4.5 20.5c.8-4 3.7-6 7.5-6s6.7 2 7.5 6',
  target: 'M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18M12 8a4 4 0 1 1 0 8a4 4 0 1 1 0-8',
  scan: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 8.500v7M12 8.500v7M16 8.500v7',
  check: 'M6 12.500l4 4 8-9',
} as const

withDefaults(defineProps<{ name: keyof typeof PATHS; size?: number; stroke?: number }>(), {
  size: 24,
  stroke: 2,
})
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    :stroke-width="stroke"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path :d="PATHS[name]" />
  </svg>
</template>

<style scoped>
svg {
  flex: none;
}
</style>

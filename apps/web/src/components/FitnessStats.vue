<script setup lang="ts">
import { formStats } from '@/composables/useFitness'
</script>

<template>
  <dl aria-live="polite">
    <div v-for="stat in formStats" :key="stat.label">
      <dt class="muted">
        <span v-if="stat.color" :style="{ background: stat.color }" />{{ stat.label }}
      </dt>
      <dd class="big-number">{{ stat.value }}</dd>
    </div>
  </dl>
</template>

<style scoped>
dl {
  flex: none;
  margin: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(88px, 1fr));
  gap: 10px;
  max-width: 340px;
}
dt {
  display: flex;
  align-items: center;
  gap: 6px;
}
dt span {
  width: 14px;
  height: 4px;
  border-radius: 2px;
}
dd {
  margin: 2px 0 0;
}
</style>

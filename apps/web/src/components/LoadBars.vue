<script setup lang="ts">
import { computed } from 'vue'
import { loadText, loadTitle, weeklyLoads } from '@/composables/useFitness'
import { formatNumber } from '@/domain/format'

defineProps<{ hasDetails?: boolean }>()
const highest = computed(() => Math.max(1, ...weeklyLoads.value.map((week) => week.total)))
</script>

<template>
  <section class="stack">
    <div class="stack tight">
      <h2 class="section-title">{{ loadTitle }}</h2>
      <p v-if="hasDetails" class="muted">Charge = durée × ressenti, tous sports confondus</p>
    </div>
    <ul>
      <li v-for="week in weeklyLoads" :key="week.label" :class="{ current: week.isCurrent }">
        <span>{{ week.label }}</span>
        <span class="total" :style="{ width: `${(week.total / highest) * 100}%` }">
          <span :style="{ width: `${(week.done / (week.total || 1)) * 100}%` }" />
        </span>
        <span class="value">{{ formatNumber(week.done) }}</span>
      </li>
    </ul>
    <p v-if="hasDetails" class="note">{{ loadText }}</p>
  </section>
</template>

<style scoped>
ul {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
li {
  display: grid;
  grid-template-columns: 78px minmax(0, 1fr) 46px;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 500;
}
.current {
  font-weight: 700;
}
.total {
  height: 20px;
  border-radius: 6px;
  background: var(--fond-doux);
  overflow: hidden;
}
.total > span {
  display: block;
  height: 100%;
  background: var(--charge-1);
}
.current .total > span {
  background: var(--sport-accent);
}
.value {
  text-align: right;
}
</style>

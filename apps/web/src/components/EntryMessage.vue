<script setup lang="ts">
import { prepareMeal } from '@/composables/useMealEditor'
import { challenge, lastEntry, undoLastEntry } from '@/composables/useNutrition'

async function undo() {
  await undoLastEntry()
  prepareMeal()
}
</script>

<template>
  <div class="message" aria-live="polite">
    <p>{{ lastEntry?.message ?? challenge }}</p>
    <button v-if="lastEntry" type="button" class="button compact" @click="undo">Annuler</button>
  </div>
</template>

<style scoped>
.message {
  position: relative;
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
p {
  font-weight: 600;
  font-size: 18px;
  line-height: 1.15;
  text-wrap: balance;
}
</style>

<script setup lang="ts">
import { computed } from 'vue'
import { parsePositive, toFieldText } from '@/domain/format'

/** Un seul grand nombre à l'écran, à écrire ou à régler avec − et +. */
const props = defineProps<{
  label: string
  unit: string
  min: number
  max: number
  step: number
  /** Point de départ de − et + tant que rien n'est écrit. */
  first: number
  problem: string
}>()
const typed = defineModel<string>({ required: true })

const current = computed(() => parsePositive(typed.value))
function change(direction: 1 | -1) {
  const next = current.value ? current.value + direction * props.step : props.first
  typed.value = toFieldText(Math.min(props.max, Math.max(props.min, next)))
}
</script>

<template>
  <div class="stack">
    <div class="row">
      <button type="button" :aria-label="`Moins, ${label}`" @click="change(-1)">−</button>
      <label>
        <span class="sr-only">{{ label }}</span>
        <input
          v-model="typed"
          inputmode="decimal"
          autocomplete="off"
          maxlength="6"
          :placeholder="String(first)"
          :aria-invalid="problem !== ''"
          :aria-describedby="problem ? 'number-problem' : undefined"
        />
        <span>{{ unit }}</span>
      </label>
      <button type="button" :aria-label="`Plus, ${label}`" @click="change(1)">+</button>
    </div>
    <p v-if="problem" id="number-problem" class="error" role="alert">{{ problem }}</p>
  </div>
</template>

<style scoped>
.row {
  display: flex;
  align-items: center;
  gap: 12px;
}
button {
  flex: none;
  width: 56px;
  height: 56px;
  border-radius: var(--rayon-bouton);
  background: var(--fond-doux);
  font-size: 26px;
  line-height: 1;
}
label {
  flex: 1 1 0;
  min-width: 0;
  padding: 0 14px;
  border-bottom: 2px solid var(--charbon);
  display: flex;
  align-items: baseline;
  gap: 8px;
}
label:focus-within {
  border-color: var(--marque-fonce);
}
input {
  flex: 1 1 0;
  min-width: 0;
  width: 100%;
  height: 72px;
  padding: 0;
  border: 0;
  outline: 0;
  background: none;
  text-align: center;
  letter-spacing: -0.03em;
  font-size: 48px;
  font-weight: 600;
}
input::placeholder {
  color: var(--contour);
}
</style>

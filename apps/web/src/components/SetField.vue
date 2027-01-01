<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { formatDecimal } from '@/domain/format'

/** Petit champ d'une série. Enregistre à la sortie, et ramène la valeur dans les limites. */
const props = defineProps<{
  value: number
  unit: string
  label: string
  min: number
  max: number
  decimals: number
}>()
const emit = defineEmits<{ save: [value: number] }>()

const savedText = computed(() => formatDecimal(props.value, props.decimals))
const typed = ref(savedText.value)
watch(savedText, (text) => {
  typed.value = text
})

function save() {
  const number = Number.parseFloat(typed.value.replace(/\s/g, '').replace(',', '.'))
  if (Number.isNaN(number)) {
    typed.value = savedText.value
    return
  }
  const rounded = Number(number.toFixed(props.decimals))
  const value = Math.min(props.max, Math.max(props.min, rounded))
  typed.value = formatDecimal(value, props.decimals)
  if (value !== props.value) emit('save', value)
}
</script>

<template>
  <label>
    <input
      v-model="typed"
      :inputmode="decimals ? 'decimal' : 'numeric'"
      autocomplete="off"
      maxlength="8"
      :aria-label="label"
      @focus="($event.target as HTMLInputElement).select()"
      @change="save"
    />
    <span aria-hidden="true">{{ unit }}</span>
  </label>
</template>

<style scoped>
label {
  flex: 1 1 0;
  min-width: 0;
  max-width: 140px;
  height: 44px;
  padding: 0 8px;
  border-radius: var(--rayon-champ);
  background: var(--fond-doux);
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 14px;
  cursor: text;
}
label:focus-within {
  outline: 3px solid var(--charbon);
  outline-offset: 2px;
}
input {
  flex: 1 1 0;
  min-width: 0;
  width: 100%;
  height: 44px;
  padding: 0;
  border: 0;
  outline: 0;
  background: none;
  text-align: right;
  font-size: 17px;
  font-weight: 600;
}
</style>

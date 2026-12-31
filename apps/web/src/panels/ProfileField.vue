<script setup lang="ts">
import { ref, useId, watch } from 'vue'
import { parsePositive, toFieldText } from '@/domain/format'

/** Enregistre à la sortie du champ, pour ne pas garder « 7 » pendant qu'on écrit « 78 ». */
const props = defineProps<{
  label: string
  unit: string
  value: number | null
  min: number
  max: number
  isInteger?: boolean
}>()
const emit = defineEmits<{ save: [value: number] }>()

const id = useId()
const typed = ref(toFieldText(props.value))
const problem = ref('')
/** Permet à un formulaire de ne pas se fermer sur une valeur refusée. */
defineExpose({ hasProblem: () => problem.value !== '' })
watch(
  () => props.value,
  (value) => {
    typed.value = toFieldText(value)
  },
)

function save() {
  problem.value = ''
  if (!typed.value.trim()) {
    typed.value = toFieldText(props.value)
    return
  }
  const number = parsePositive(typed.value)
  const value = props.isInteger ? Math.round(number) : number
  if (value < props.min || value > props.max) {
    problem.value = `Entre ${props.min} et ${props.max} ${props.unit}`
    return
  }
  if (value !== props.value) emit('save', value)
}
</script>

<template>
  <label :for="id" class="field">
    {{ label }}
    <span class="input box">
      <input
        :id="id"
        v-model="typed"
        inputmode="decimal"
        autocomplete="off"
        :aria-invalid="problem !== ''"
        :aria-describedby="problem ? `${id}-problem` : undefined"
        @change="save"
      />{{ unit }}
    </span>
    <span v-if="problem" :id="`${id}-problem`" class="error" role="alert">{{ problem }}</span>
  </label>
</template>

<style scoped>
.box {
  padding: 0 14px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
}
.box:focus-within {
  outline: 3px solid var(--charbon);
  outline-offset: 2px;
}
input {
  flex: 1 1 0;
  min-width: 0;
  width: 100%;
  height: 48px;
  padding: 0;
  border: 0;
  outline: 0;
  background: none;
  font-size: 22px;
  font-weight: 600;
}
</style>

<script setup lang="ts" generic="Value extends string">
defineProps<{
  options: readonly { value: Value; label: string }[]
  label: string
  /** « raised » : pastille blanche. « sport » : pastille à la couleur du sport. */
  look?: 'raised' | 'sport' | 'on-sport'
}>()
const selected = defineModel<Value>({ required: true })
</script>

<template>
  <div class="segments" :class="look ?? 'raised'" role="group" :aria-label="label">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      :aria-pressed="selected === option.value"
      @click="selected = option.value"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<style scoped>
.segments {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  padding: 4px;
  border-radius: var(--rayon-bouton);
  background: var(--fond-doux);
}
button {
  min-height: 44px;
  padding: 0 4px;
  border-radius: var(--rayon-bouton);
  font-weight: 500;
}
button[aria-pressed='true'] {
  background: var(--blanc);
  font-weight: 700;
}
.sport {
  flex: none;
  width: 160px;
  padding: 3px;
}
.sport button {
  font-size: 15px;
  font-weight: 700;
}
.sport button[aria-pressed='true'] {
  background: var(--sport);
  color: var(--sport-texte);
}
.on-sport {
  background: var(--sport-profond);
}
.on-sport button {
  font-weight: 700;
}
.on-sport button[aria-pressed='true'] {
  color: var(--charbon);
}
</style>

<script setup lang="ts">
defineProps<{ value: string; label: string; look?: 'soft' | 'deep' }>()
defineEmits<{ less: []; more: [] }>()
</script>

<template>
  <div class="stepper" :class="look ?? 'soft'">
    <button type="button" :aria-label="`Moins, ${label}`" @click="$emit('less')">−</button>
    <span aria-live="polite">{{ value }}</span>
    <button type="button" :aria-label="`Plus, ${label}`" @click="$emit('more')">+</button>
  </div>
</template>

<style scoped>
.stepper {
  flex: none;
  display: flex;
  align-items: center;
}
button {
  width: 44px;
  height: 44px;
  border-radius: var(--rayon-bouton);
  background: var(--fond-doux);
  font-size: 22px;
  line-height: 1;
}
.deep button {
  background: var(--sport-profond);
  color: var(--blanc);
}
span {
  min-width: 62px;
  padding: 0 2px;
  text-align: center;
  font-weight: 600;
  font-size: 15px;
  white-space: nowrap;
}
</style>

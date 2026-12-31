<script setup lang="ts">
import { isWide } from '@/composables/useLayout'
import AppIcon from './AppIcon.vue'

/** En-tête des panneaux : titre principal sur téléphone, titre secondaire sur ordinateur. */
defineProps<{ title: string; tone: 'nutrition' | 'sport'; hasBack?: boolean }>()
defineEmits<{ back: [] }>()
</script>

<template>
  <header :class="[tone, { 'with-back': hasBack }]">
    <div class="line">
      <button v-if="hasBack" class="back" type="button" aria-label="Retour" @click="$emit('back')">
        <AppIcon name="back" :stroke="2.6" />
      </button>
      <component :is="isWide ? 'h2' : 'h1'">{{ title }}</component>
      <slot name="action" />
    </div>
    <slot />
  </header>
</template>

<style scoped>
header {
  flex: none;
  padding: max(26px, env(safe-area-inset-top)) var(--marge) 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.with-back {
  padding-top: max(18px, env(safe-area-inset-top));
  padding-left: 12px;
}
.nutrition {
  background: var(--nutrition);
}
.sport {
  background: var(--sport);
  color: var(--sport-texte);
}
.line {
  display: flex;
  align-items: center;
  gap: 4px;
}
h1,
h2 {
  font-size: 28px;
  letter-spacing: -0.03em;
  line-height: 1;
  overflow-wrap: anywhere;
}
.back {
  flex: none;
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
}
.sport :focus-visible {
  outline-color: currentColor;
}
</style>

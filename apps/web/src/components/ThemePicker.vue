<script setup lang="ts">
import { THEME_IDS } from '@forme/shared'
import { profile, updateProfile } from '@/composables/useProfile'
import { THEME_NAMES } from '@/domain/themes'
import AppIcon from './AppIcon.vue'
</script>

<template>
  <div class="themes" role="group" aria-label="Couleur de l’app">
    <button
      v-for="id in THEME_IDS"
      :key="id"
      type="button"
      class="option"
      :aria-pressed="profile.theme === id"
      @click="updateProfile({ theme: id })"
    >
      <span class="swatch" :data-theme="id">
        <AppIcon v-if="profile.theme === id" name="check" :size="18" :stroke="3" />
      </span>
      {{ THEME_NAMES[id] }}
    </button>
  </div>
</template>

<style scoped>
.themes {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 8px;
}
.option {
  min-height: 56px;
  padding: 0 12px;
  display: flex;
  align-items: center;
  gap: 12px;
}
.swatch {
  flex: none;
  width: 32px;
  height: 32px;
  border: var(--trait) solid var(--charbon);
  border-radius: 50%;
  background: var(--marque);
  color: var(--charbon);
  display: grid;
  place-items: center;
}
</style>

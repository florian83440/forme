<script setup lang="ts">
import { computed } from 'vue'
import { drawingUrl } from '@/domain/drawings'
import { findInLibrary } from '@/domain/exercises'
import AppIcon from './AppIcon.vue'

const props = defineProps<{ name: string }>()
const drawing = computed(() => findInLibrary(props.name)?.endDrawing)
</script>

<template>
  <span class="thumbnail">
    <img v-if="drawing" :src="drawingUrl(drawing)" alt="" loading="lazy" />
    <AppIcon v-else name="sport" :size="40" :stroke="1.6" />
  </span>
</template>

<style scoped>
.thumbnail {
  flex: none;
  width: 60px;
  height: 60px;
  padding: 3px;
  border-radius: var(--rayon-champ);
  background: var(--sport-accent);
  color: var(--blanc);
  display: grid;
  place-items: center;
}
img {
  display: block;
  width: 54px;
  height: 54px;
  object-fit: contain;
}
</style>

<script setup lang="ts">
/** L'assiette de l'accueil : une part par repas, pleine quand il est noté. */
defineProps<{ filled: boolean[] }>()

const CENTER = 200
const INNER_RADIUS = 62
const OUTER_RADIUS = 156
const SLICE_DEGREES = 45
/** Écart entre deux parts, le même au centre et au bord. */
const HALF_GAP = 5
const COLORS = ['matin', 'midi', 'collation', 'soir'].map((meal) => `var(--repas-${meal})`)

function pointAt(radius: number, degrees: number, side: 1 | -1): string {
  const angle = (degrees * Math.PI) / 180 + side * Math.asin(HALF_GAP / radius)
  return `${CENTER - radius * Math.sin(angle)} ${CENTER - radius * Math.cos(angle)}`
}
/** Les parts vont du haut vers le bas, par la gauche : la droite est coupée par l'écran. */
const slices = COLORS.map((color, index) => {
  const from = index * SLICE_DEGREES
  const to = from + SLICE_DEGREES
  const outer = `${pointAt(OUTER_RADIUS, from, 1)}A${OUTER_RADIUS} ${OUTER_RADIUS} 0 0 0 ${pointAt(OUTER_RADIUS, to, -1)}`
  const inner = `${pointAt(INNER_RADIUS, to, -1)}A${INNER_RADIUS} ${INNER_RADIUS} 0 0 1 ${pointAt(INNER_RADIUS, from, 1)}`
  return { color, path: `M${outer}L${inner}Z` }
})
</script>

<template>
  <svg viewBox="0 0 200 400" aria-hidden="true">
    <circle class="rim" cx="200" cy="200" r="192" />
    <circle class="well" cx="200" cy="200" r="170" />
    <g v-for="(slice, index) in slices" :key="slice.color">
      <path class="empty" :d="slice.path" />
      <path class="meal" :class="{ filled: filled[index] }" :d="slice.path" :fill="slice.color" />
    </g>
  </svg>
</template>

<style scoped>
svg {
  overflow: visible;
}
.rim {
  fill: var(--blanc);
  stroke: var(--contour);
}
.well {
  fill: none;
  stroke: var(--ligne);
}
.empty {
  fill: var(--nutrition);
}
.meal {
  opacity: 0;
  transform: scale(0.9);
  transform-origin: 200px 200px;
  transition:
    opacity 0.4s,
    transform 0.4s;
}
.meal.filled {
  opacity: 1;
  transform: none;
}
</style>

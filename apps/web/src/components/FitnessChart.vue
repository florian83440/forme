<script setup lang="ts">
import { computed } from 'vue'
import {
  curve,
  curveLabels,
  FATIGUE_COLORS,
  LAST_DAY_INDEX,
  nowIndex,
  shownDay,
  shownDescription,
  shownPoint,
} from '@/composables/useFitness'
import { formLevel } from '@/domain/load'

/** Condition en charbon, fatigue colorée selon son niveau, suite prévue en pointillé. */
defineProps<{ height: number; isInteractive?: boolean }>()

const WIDTH = 350
const HEIGHT = 150
const MARGIN_X = 8
const TOP = 14
const BOTTOM = 136

const range = computed(() => {
  const values = curve.value.flatMap(({ fitness, fatigue }) => [fitness, fatigue])
  const min = Math.min(...values)
  return { min, span: Math.max(...values) - min || 1 }
})
const round = (value: number) => Math.round(value * 10) / 10
const x = (index: number) =>
  round(MARGIN_X + (index / LAST_DAY_INDEX) * (WIDTH - 2 * MARGIN_X))
const y = (value: number) =>
  round(BOTTOM - ((value - range.value.min) / range.value.span) * (BOTTOM - TOP))

const fitnessPath = (from: number, to: number) =>
  curve.value
    .slice(from, to + 1)
    .map(({ fitness }, index) => `${index ? 'L' : 'M'}${x(from + index)} ${y(fitness)}`)
    .join('')

/** Un tracé par niveau, avec les seuls segments de cette couleur. */
const fatiguePaths = (from: number, to: number) =>
  FATIGUE_COLORS.map((color, level) => {
    let path = ''
    for (let index = from + 1; index <= to; index++) {
      const point = curve.value[index]!
      if (formLevel(point) !== level) continue
      path += `M${x(index - 1)} ${y(curve.value[index - 1]!.fatigue)}L${x(index)} ${y(point.fatigue)}`
    }
    return { color, path }
  }).filter(({ path }) => path)

const past = computed(() => fatiguePaths(0, nowIndex.value))
const next = computed(() => fatiguePaths(nowIndex.value, LAST_DAY_INDEX))
const position = (value: number) => ({
  left: `${(x(shownDay.value) / WIDTH) * 100}%`,
  top: `${(y(value) / HEIGHT) * 100}%`,
})
</script>

<template>
  <div class="chart">
    <div class="plot" :style="{ height: `${height}px` }">
      <svg
        preserveAspectRatio="none"
        :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
        aria-hidden="true"
        fill="none"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path class="grid" d="M0 10H350M0 75H350M0 140H350" />
        <path v-if="isInteractive" class="cursor" :d="`M${x(shownDay)} 6V144`" />
        <path
          v-for="line in next"
          :key="line.color"
          class="fatigue planned"
          :d="line.path"
          :stroke="line.color"
        />
        <path class="fitness planned" :d="fitnessPath(nowIndex, LAST_DAY_INDEX)" />
        <path
          v-for="line in past"
          :key="line.color"
          class="fatigue"
          :d="line.path"
          :stroke="line.color"
        />
        <path class="fitness" :d="fitnessPath(0, nowIndex)" />
      </svg>
      <span
        class="point"
        :style="{ ...position(shownPoint.fatigue), background: FATIGUE_COLORS[formLevel(shownPoint)] }"
      />
      <span class="point small-point" :style="position(shownPoint.fitness)" />
      <input
        v-if="isInteractive"
        v-model.number="shownDay"
        type="range"
        min="0"
        :max="LAST_DAY_INDEX"
        aria-label="Jour affiché"
        :aria-valuetext="shownDescription"
      />
    </div>
    <div class="labels small">
      <span v-for="label in curveLabels" :key="label">{{ label }}</span>
    </div>
  </div>
</template>

<style scoped>
.plot {
  position: relative;
}
svg,
input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
path {
  vector-effect: non-scaling-stroke;
}
.grid {
  stroke: var(--ligne);
}
.cursor {
  stroke: var(--charbon);
}
.fatigue {
  stroke-width: 3;
}
.fatigue.planned {
  stroke-dasharray: 1 5;
}
.fitness {
  stroke: var(--charbon);
  stroke-width: 2.5;
}
.fitness.planned {
  stroke-width: 2;
  stroke-dasharray: 3 5;
}
.point {
  position: absolute;
  width: 16px;
  height: 16px;
  margin: -8px 0 0 -8px;
  border: 2px solid var(--blanc);
  border-radius: 50%;
}
.small-point {
  width: 14px;
  height: 14px;
  margin: -7px 0 0 -7px;
  background: var(--charbon);
}
input {
  margin: 0;
  opacity: 0;
  cursor: ew-resize;
}
.plot:has(input:focus-visible) {
  outline: 3px solid var(--charbon);
  outline-offset: 2px;
}
.labels {
  margin-top: 4px;
  display: flex;
  justify-content: space-between;
}
</style>

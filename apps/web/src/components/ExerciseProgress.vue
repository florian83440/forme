<script setup lang="ts">
import { computed, ref } from 'vue'
import { isWide } from '@/composables/useLayout'
import { sessions } from '@/composables/useTraining'
import { formatTinyDate } from '@/domain/dates'
import { formatDecimal, formatKg, plural } from '@/domain/format'
import {
  exerciseProgress,
  type ExerciseProgress,
  type ProgressMetric,
} from '@/domain/progress'
import SegmentedControl from './SegmentedControl.vue'

const METRICS = [
  { value: 'load', label: 'Poids' },
  { value: 'sets', label: 'Séries' },
] as const

const WIDTH = 350
const TOP = 34
const BOTTOM = 88
const FLAT_LINE = 60

const metric = ref<ProgressMetric>('load')
const openName = ref<string | null>(null)
const lifts = computed(() => exerciseProgress(sessions.value, metric.value))
/** Sur téléphone, un seul graphique ouvert. Sur ordinateur, tous sont visibles. */
const shownName = computed(() => openName.value ?? lifts.value[0]?.name)
const isOpen = (name: string) => isWide.value || shownName.value === name
const toggle = (name: string) => {
  openName.value = shownName.value === name ? '' : name
}

const withUnit = (value: number) =>
  metric.value === 'load' ? formatKg(value, 2) : plural(value, 'série')
const lastValue = (lift: ExerciseProgress) => withUnit(lift.points.at(-1)!.value)

function describeGain({ points, gain, isRecord }: ExerciseProgress): string {
  if (points.length < 2) return 'Première fois'
  if (!gain) return `Stable sur ${points.length} séances`
  const sign = gain < 0 ? '−' : '+'
  const record = isRecord ? ', ton record' : ''
  return `${sign}${withUnit(Math.abs(gain))} en ${points.length} séances${record}`
}

function place({ points }: ExerciseProgress) {
  const values = points.map(({ value }) => value)
  const min = Math.min(...values)
  const span = Math.max(...values) - min
  return points.map(({ date, value }, index) => ({
    date: formatTinyDate(date),
    value: formatDecimal(value, 2),
    x: points.length < 2 ? WIDTH / 2 : 24 + (index * (WIDTH - 48)) / (points.length - 1),
    y: span ? BOTTOM - ((value - min) / span) * (BOTTOM - TOP) : FLAT_LINE,
  }))
}
const pathOf = (lift: ExerciseProgress) =>
  place(lift)
    .map(({ x, y }, index) => `${index ? 'L' : 'M'}${x} ${y}`)
    .join('')
const describe = (lift: ExerciseProgress) =>
  `${lift.name} : ${lift.points.map(({ date, value }) => `${formatTinyDate(date)}, ${withUnit(value)}`).join(' ; ')}`
</script>

<template>
  <section class="stack">
    <div class="between">
      <div class="stack tight">
        <h2 class="section-title">Tes progressions</h2>
        <p class="muted">
          {{ metric === 'load' ? 'Poids de travail' : 'Nombre de séries' }} à chaque séance.
        </p>
      </div>
      <SegmentedControl v-model="metric" :options="METRICS" label="Mesure" look="sport" />
    </div>
    <p v-if="!lifts.length" class="info">
      Remplis une séance de salle exercice par exercice : ta progression s’affichera ici.
    </p>
    <ul v-else>
      <li v-for="lift in lifts" :key="lift.name" :class="{ wide: isWide }">
        <div v-if="isWide" class="texts">
          <h3>{{ lift.name }}</h3>
          <strong class="big-number">{{ lastValue(lift) }}</strong>
          <span class="muted">{{ describeGain(lift) }}</span>
        </div>
        <button
          v-else
          type="button"
          class="list-row"
          :aria-expanded="isOpen(lift.name)"
          @click="toggle(lift.name)"
        >
          <span class="texts">
            <strong>{{ lift.name }}</strong>
            <span class="muted">{{ describeGain(lift) }}</span>
          </span>
          <strong class="value" :class="{ record: lift.isRecord && isOpen(lift.name) }">
            {{ lastValue(lift) }}
          </strong>
        </button>
        <div v-if="isOpen(lift.name)" class="chart" role="img" :aria-label="describe(lift)">
          <svg preserveAspectRatio="none" :viewBox="`0 0 ${WIDTH} 128`" aria-hidden="true">
            <path class="axis" d="M0 100H350" />
            <path class="line" :d="pathOf(lift)" />
          </svg>
          <div
            v-for="(point, index) in place(lift)"
            :key="index"
            class="point"
            :style="{ left: `${(point.x / WIDTH) * 100}%` }"
          >
            <strong :style="{ top: `${point.y - 28}px` }">{{ point.value }}</strong>
            <span class="dot" :style="{ top: `${point.y - 6}px` }" />
            <span class="date small">{{ point.date }}</span>
          </div>
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
li {
  border-bottom: 1px solid var(--ligne);
}
li.wide {
  padding: 10px 0;
  display: grid;
  grid-template-columns: 190px minmax(0, 1fr);
  align-items: center;
  gap: 20px;
}
.list-row {
  border: 0;
}
.value {
  flex: none;
  font-size: 18px;
  font-weight: 600;
  white-space: nowrap;
}
.record {
  padding: 6px 14px;
  border-radius: var(--rayon-bouton);
  background: var(--sport-vif);
}
.chart {
  position: relative;
  height: 128px;
}
svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
path {
  fill: none;
  vector-effect: non-scaling-stroke;
}
.axis {
  stroke: var(--ligne);
}
.line {
  stroke: var(--sport-accent);
  stroke-width: 2.5;
  stroke-linejoin: round;
}
.point {
  position: absolute;
  top: 0;
  width: 0;
  height: 100%;
  display: flex;
  justify-content: center;
}
.point > * {
  position: absolute;
}
.point > strong {
  font-size: 14px;
}
.dot {
  width: 12px;
  height: 12px;
  border: 2px solid var(--blanc);
  border-radius: 50%;
  background: var(--sport-accent);
}
.date {
  top: 106px;
}
</style>

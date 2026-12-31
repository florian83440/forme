<script setup lang="ts">
import { computed, ref } from 'vue'
import { recordWeight, sortedWeighIns } from '@/composables/useProfile'
import { today } from '@/composables/useToday'
import { formatShortDate } from '@/domain/dates'
import { formatKg, parsePositive } from '@/domain/format'
import { weightTrend } from '@/domain/progress'

const MIN_KG = 25
const MAX_KG = 400
const SHOWN_WEIGH_INS = 30
const WIDTH = 350
const HEIGHT = 110
const PADDING = 10

const typed = ref('')
const problem = ref('')
const isSaved = ref(false)

// La tendance se calcule sur toutes les pesées, puis on montre les dernières.
const trend = computed(() => weightTrend(sortedWeighIns.value).slice(-SHOWN_WEIGH_INS))
const last = computed(() => trend.value.at(-1))
const todayWeight = computed(() => sortedWeighIns.value.find(({ date }) => date === today.value))

async function save() {
  const kg = parsePositive(typed.value)
  isSaved.value = false
  if (kg < MIN_KG || kg > MAX_KG) {
    problem.value = `Écris un poids entre ${MIN_KG} et ${MAX_KG} kg, par exemple 62,5.`
    return
  }
  problem.value = ''
  await recordWeight(kg)
  typed.value = ''
  isSaved.value = true
}

const points = computed(() => {
  const values = trend.value.flatMap(({ kg, trendKg }) => [kg, trendKg])
  const min = Math.min(...values)
  const span = Math.max(...values) - min || 1
  const y = (value: number) => HEIGHT - PADDING - ((value - min) / span) * (HEIGHT - 2 * PADDING)
  return trend.value.map(({ kg, trendKg }, index) => ({
    x: PADDING + (index / Math.max(1, trend.value.length - 1)) * (WIDTH - 2 * PADDING),
    kg: y(kg),
    trend: y(trendKg),
  }))
})
const trendPath = computed(() =>
  points.value.map(({ x, trend: y }, index) => `${index ? 'L' : 'M'}${x} ${y}`).join(''),
)
const description = computed(
  () =>
    `Poids, tendance de ${formatKg(trend.value[0]!.trendKg)} à ${formatKg(last.value!.trendKg)}`,
)
</script>

<template>
  <section class="stack">
    <h2 class="section-title">Ton poids</h2>
    <template v-if="trend.length > 1">
      <p class="note">
        Tendance : <strong>{{ formatKg(last!.trendKg) }}</strong>. Elle lisse les variations d’un
        jour à l’autre.
      </p>
      <div class="chart" role="img" :aria-label="description">
        <svg preserveAspectRatio="none" :viewBox="`0 0 ${WIDTH} ${HEIGHT}`" aria-hidden="true">
          <path :d="trendPath" />
        </svg>
        <span
          v-for="(point, index) in points"
          :key="index"
          :style="{ left: `${(point.x / WIDTH) * 100}%`, top: `${point.kg}px` }"
        />
      </div>
      <p class="between small">
        <span>{{ formatShortDate(trend[0]!.date) }}</span>
        <span>{{ formatShortDate(last!.date) }}</span>
      </p>
    </template>
    <p v-else class="muted">
      {{ last ? `${formatKg(last.kg)} au départ. ` : '' }}La tendance s’affiche dès la deuxième
      pesée.
    </p>
    <form novalidate @submit.prevent="save">
      <label for="weigh-in" class="field">
        {{ todayWeight ? 'Corriger la pesée du jour (kg)' : 'Pesée du jour (kg)' }}
      </label>
      <div class="between">
        <input
          id="weigh-in"
          v-model="typed"
          class="input"
          inputmode="decimal"
          autocomplete="off"
          :placeholder="todayWeight ? formatKg(todayWeight.kg) : ''"
          :aria-invalid="problem !== ''"
          aria-describedby="weigh-in-status"
        />
        <button type="submit" class="button compact">Noter mon poids</button>
      </div>
      <p id="weigh-in-status" :class="problem ? 'error' : 'note'" role="status">
        {{ problem || (isSaved ? 'C’est noté.' : '') }}
      </p>
    </form>
  </section>
</template>

<style scoped>
form {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.chart {
  position: relative;
  height: 110px;
}
svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
path {
  fill: none;
  stroke: var(--charbon);
  stroke-width: 2.5;
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
}
.chart > span {
  position: absolute;
  width: 8px;
  height: 8px;
  margin: -4px 0 0 -4px;
  border-radius: 50%;
  background: var(--contour-fort);
}
</style>

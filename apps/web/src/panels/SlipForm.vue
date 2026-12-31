<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  baseDeficit,
  logSlip,
  plannedDeficit,
  removeSlip,
  slipsThisWeek,
} from '@/composables/useNutrition'
import { needs } from '@/composables/useProfile'
import { formatDate } from '@/domain/dates'
import { formatKcal, formatKg } from '@/domain/format'
import { KCAL_PER_KG } from '@/domain/needs'
import { SLIP_AMOUNTS, SLIP_TYPES, slipKcal } from '@/domain/nutrition'

const NORMAL_AMOUNT = 1

const router = useRouter()
const typeIndex = ref(0)
const amountIndex = ref(NORMAL_AMOUNT)
const isSaving = ref(false)

const type = computed(() => SLIP_TYPES[typeIndex.value]!)
const amount = computed(() => SLIP_AMOUNTS[amountIndex.value]!)
const kcal = computed(() => slipKcal(type.value.kcal, amount.value.factor))

const before = computed(() => Math.max(0, plannedDeficit.value ?? 0))
const after = computed(() => (plannedDeficit.value ?? 0) - kcal.value)
const toKg = (value: number) => formatKg(value / KCAL_PER_KG, 2)
const percentOf = (value: number) =>
  `${(Math.max(0, value) / (baseDeficit.value ?? 1)) * 100}%`

const title = computed(() => {
  if (plannedDeficit.value === null) return 'L’effet sur ta semaine'
  return after.value > 0
    ? 'Tu restes en perte de poids'
    : 'Semaine sans perte de poids, on repart lundi'
})
const explanation = computed(() => {
  if (plannedDeficit.value === null) {
    return `Cet écart ajoute environ ${toKg(kcal.value)} à ta semaine.`
  }
  return after.value > 0
    ? `Environ ${toKg(after.value)} perdus cette semaine au lieu de ${toKg(before.value)}.`
    : 'Un écart noté reste une journée suivie.'
})

async function save() {
  if (isSaving.value) return
  isSaving.value = true
  try {
    await logSlip(type.value.name, amount.value.name, kcal.value)
    await router.push('/')
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <form class="screen" @submit.prevent="save">
    <div class="scroll content">
      <div class="columns two" role="group" aria-label="Type d’écart">
        <button
          v-for="(option, index) in SLIP_TYPES"
          :key="option.name"
          type="button"
          class="option light type"
          :aria-pressed="index === typeIndex"
          @click="typeIndex = index"
        >
          {{ option.name }}
          <span class="muted">≈ {{ formatKcal(option.kcal) }}</span>
        </button>
      </div>
      <div class="columns three" role="group" aria-label="Quantité">
        <button
          v-for="(option, index) in SLIP_AMOUNTS"
          :key="option.name"
          type="button"
          class="option light"
          :aria-pressed="index === amountIndex"
          @click="amountIndex = index"
        >
          {{ option.name }}
        </button>
      </div>
      <section class="card stack" aria-live="polite">
        <h2 class="section-title">{{ title }}</h2>
        <template v-if="plannedDeficit !== null">
          <div class="stack tight note">
            <div class="between">
              <span>Déficit prévu cette semaine</span><strong>{{ formatKcal(before) }}</strong>
            </div>
            <div class="bar planned" :style="{ width: percentOf(before) }" />
          </div>
          <div class="stack tight note">
            <div class="between">
              <span>Avec cet écart</span><strong>{{ formatKcal(Math.max(0, after)) }}</strong>
            </div>
            <div class="bar track">
              <div class="bar effect" :style="{ width: percentOf(after) }" />
            </div>
          </div>
        </template>
        <p class="note">{{ explanation }}</p>
        <p v-if="!needs" class="note">
          <RouterLink to="/profil">Complète ton profil</RouterLink> pour comparer avec ton déficit
          de la semaine.
        </p>
      </section>
      <section v-if="slipsThisWeek.length" class="stack tight">
        <h2 class="section-title">Notés cette semaine</h2>
        <ul>
          <li v-for="slip in slipsThisWeek" :key="slip.id" class="list-row">
            <span class="texts">
              <strong>{{ slip.type }}</strong>
              <span class="muted">
                {{ formatDate(slip.date, { weekday: 'long' }) }}, {{ formatKcal(slip.kcal) }}
              </span>
            </span>
            <button
              type="button"
              class="link-button"
              :aria-label="`Retirer ${slip.type}`"
              @click="removeSlip(slip.id)"
            >
              Retirer
            </button>
          </li>
        </ul>
      </section>
    </div>
    <div class="footer">
      <button type="submit" class="button primary main" :disabled="isSaving">
        Noter cet écart · {{ formatKcal(kcal) }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.columns {
  gap: 8px;
}
.type {
  min-height: 60px;
  padding: 8px 14px;
  text-align: left;
  font-size: 16px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.type .muted {
  font-weight: 400;
}
.type[aria-pressed='true'] .muted {
  color: var(--charbon);
}
.bar {
  height: 8px;
  border-radius: var(--rayon-jauge);
  transition: width 0.4s;
}
.planned {
  background: var(--charbon);
}
.track {
  background: var(--contour);
  border-radius: var(--rayon-jauge);
}
.effect {
  background: var(--effet-ecart);
}
</style>

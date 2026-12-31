<script setup lang="ts">
import { computed, onBeforeUnmount } from 'vue'
import BodyMap from '@/components/BodyMap.vue'
import CoachCard from '@/components/CoachCard.vue'
import EntryMessage from '@/components/EntryMessage.vue'
import FitnessChart from '@/components/FitnessChart.vue'
import FitnessStats from '@/components/FitnessStats.vue'
import MealPlate from '@/components/MealPlate.vue'
import ProgressBar from '@/components/ProgressBar.vue'
import WeekColumns from '@/components/WeekColumns.vue'
import { bodyTitle } from '@/composables/useBody'
import { formText, formTitle, hasSessions } from '@/composables/useFitness'
import { openMode } from '@/composables/useMealEditor'
import { baseDeficit, plannedDeficit, todayTotals } from '@/composables/useNutrition'
import { currentWeight, profile, startWeight } from '@/composables/useProfile'
import { today } from '@/composables/useToday'
import { clearEntryMessage, todayMeals } from '@/composables/useTodayMeals'
import { accountName } from '@/data/account'
import { formatLongDate } from '@/domain/dates'
import { formatKcal, formatKg, upperFirst } from '@/domain/format'
import { KCAL_PER_KG } from '@/domain/needs'
import { weightProgress } from '@/domain/progress'

interface Tile {
  label: string
  value: string
  detail: string
  percent: number
  look: 'energy' | 'protein' | 'weight' | 'deficit'
}

const tiles = computed<Tile[]>(() => {
  const { targetKcal, targetProtein, goalKg } = profile.value
  const { kcal, protein } = todayTotals.value
  const list: Tile[] = [
    {
      label: 'Énergie',
      value: formatKcal(kcal),
      detail: targetKcal ? `sur ${formatKcal(targetKcal)}` : 'objectif à fixer',
      percent: targetKcal ? (kcal / targetKcal) * 100 : 0,
      look: 'energy',
    },
    {
      label: 'Protéines',
      value: `${Math.round(protein)} g`,
      detail: targetProtein ? `sur ${targetProtein} g` : 'objectif à fixer',
      percent: targetProtein ? (protein / targetProtein) * 100 : 0,
      look: 'protein',
    },
    {
      label: 'Poids',
      value: currentWeight.value ? formatKg(currentWeight.value) : 'À noter',
      detail: goalKg ? `objectif ${formatKg(goalKg)}` : 'objectif à fixer',
      percent: weightProgress(startWeight.value, currentWeight.value, goalKg),
      look: 'weight',
    },
  ]
  if (plannedDeficit.value !== null && baseDeficit.value !== null) {
    const deficit = Math.max(0, plannedDeficit.value)
    list.push({
      label: 'Déficit prévu',
      value: formatKcal(deficit),
      detail: deficit ? `−${formatKg(deficit / KCAL_PER_KG, 2)} en 7 jours` : 'semaine sans perte',
      percent: (deficit / baseDeficit.value) * 100,
      look: 'deficit',
    })
  }
  return list
})
onBeforeUnmount(clearEntryMessage)
</script>

<template>
  <div class="scroll">
    <section class="top">
      <MealPlate class="plate" :filled="todayMeals.map((meal) => meal.isLogged)" />
      <p class="date">{{ upperFirst(formatLongDate(today)) }}</p>
      <h1 class="page-title">Salut {{ accountName }}</h1>
      <ul>
        <li v-for="meal in todayMeals" :key="meal.label">
          <button
            type="button"
            class="meal"
            :aria-label="`${meal.label}, ${meal.isLogged ? meal.kcal : 'à noter'}`"
            @click="meal.open"
          >
            <strong>{{ meal.label }}</strong>
            <span>{{ meal.description }}</span>
          </button>
          <strong v-if="meal.isLogged">{{ meal.kcal }}</strong>
          <button v-else type="button" class="log" :aria-label="meal.buttonHint" @click="meal.log">
            Noter
          </button>
        </li>
      </ul>
      <EntryMessage class="message" />
    </section>
    <section class="board" aria-label="Tableau de bord">
      <div class="tiles">
        <div v-for="tile in tiles" :key="tile.label" class="tile" :class="tile.look">
          <h2>{{ tile.label }}</h2>
          <strong>{{ tile.value }}</strong>
          <ProgressBar :percent="tile.percent" color="var(--jauge)" track="var(--blanc)" />
          <span>{{ tile.detail }}</span>
        </div>
      </div>
      <div class="actions">
        <CoachCard />
        <button type="button" class="button slip" @click="openMode('slip')">
          J’ai fait un écart, voir l’impact
        </button>
      </div>
      <div class="charts">
        <section class="stack">
          <h2 class="section-title">{{ formTitle }}</h2>
          <template v-if="hasSessions">
            <FitnessStats />
            <FitnessChart :height="100" />
          </template>
          <p v-else class="muted">{{ formText }}</p>
        </section>
        <section class="stack">
          <div class="between">
            <h2 class="section-title">{{ bodyTitle }}</h2>
            <RouterLink to="/sport/corps" class="more">Détail</RouterLink>
          </div>
          <BodyMap :height="170" />
        </section>
      </div>
      <WeekColumns is-compact />
    </section>
  </div>
</template>

<style scoped>
.top {
  position: relative;
  overflow: hidden;
  padding: 22px 32px 8px;
  background: var(--nutrition);
}
.plate {
  position: absolute;
  right: 0;
  top: 18px;
  width: 150px;
  height: 300px;
}
.date {
  margin-bottom: 4px;
  font-weight: 500;
}
ul {
  position: relative;
  margin: 8px 150px 8px 0;
}
li {
  min-height: 44px;
  border-bottom: 1px solid var(--nutrition-ombre);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}
li strong {
  flex: none;
  font-weight: 600;
}
.meal {
  flex: 1 1 0;
  min-width: 0;
  min-height: 43px;
  text-align: left;
  display: flex;
  align-items: center;
  gap: 12px;
}
.meal strong {
  width: 124px;
}
.meal span {
  min-width: 0;
  font-size: 15px;
  line-height: 1.2;
  overflow-wrap: anywhere;
}
.log,
.more {
  position: relative;
}
/* Zone de clic de 44 px, plus haute que le dessin. */
.log::after {
  content: '';
  position: absolute;
  inset: -4px 0;
}
.more::after {
  content: '';
  position: absolute;
  inset: -12px 0;
}
.log {
  flex: none;
  min-height: 36px;
  padding: 0 18px;
  border-radius: var(--rayon-bouton);
  background: var(--charbon);
  color: var(--blanc);
  font-size: 15px;
  font-weight: 700;
}
.message {
  max-width: 480px;
  justify-content: flex-start;
}
.board {
  padding: 16px 32px 18px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.tiles {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
}
.tile {
  padding: 12px 14px 11px;
  border-radius: var(--rayon-champ);
  display: flex;
  flex-direction: column;
  gap: 7px;
  font-size: 14px;
}
.tile h2 {
  font-size: 15px;
  font-weight: 400;
}
.tile strong {
  font-size: 25px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}
.energy {
  --jauge: var(--jauge-energie);
  background: var(--vif-soleil-pale);
}
.protein {
  --jauge: var(--jauge-proteines);
  background: var(--vif-orange-pale);
}
.weight {
  --jauge: var(--vif-bleu);
  background: var(--vif-bleu-pale);
}
.deficit {
  --jauge: var(--vif-vert);
  background: var(--vif-vert-pale);
}
.actions {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
  gap: 16px;
}
.slip {
  border-radius: var(--rayon-carte);
  background: var(--vif-orange-pale);
}
.charts {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
  gap: 36px;
}
.charts .section-title {
  font-size: 19px;
}
.more {
  flex: none;
  font-size: 15px;
  font-weight: 700;
  text-underline-offset: 3px;
}
</style>

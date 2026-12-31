<script setup lang="ts">
import { computed, onBeforeUnmount } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import CoachCard from '@/components/CoachCard.vue'
import EntryMessage from '@/components/EntryMessage.vue'
import MealPlate from '@/components/MealPlate.vue'
import ProgressBar from '@/components/ProgressBar.vue'
import { openMode } from '@/composables/useMealEditor'
import { todayTotals } from '@/composables/useNutrition'
import { profile } from '@/composables/useProfile'
import { isSetupComplete, openSetup, pending } from '@/composables/useSetup'
import { today } from '@/composables/useToday'
import { clearEntryMessage, todayMeals } from '@/composables/useTodayMeals'
import { accountName } from '@/data/account'
import { formatLongDate } from '@/domain/dates'
import { formatNumber, plural, upperFirst } from '@/domain/format'

const gauges = computed(() => [
  {
    label: 'Énergie',
    value: todayTotals.value.kcal,
    target: profile.value.targetKcal,
    unit: 'kcal',
    color: 'var(--jauge-energie)',
  },
  {
    label: 'Protéines',
    value: todayTotals.value.protein,
    target: profile.value.targetProtein,
    unit: 'g',
    color: 'var(--jauge-proteines)',
  },
])
onBeforeUnmount(clearEntryMessage)
</script>

<template>
  <div class="scroll">
    <section class="top on-orange">
      <div>
        <p class="date">{{ upperFirst(formatLongDate(today)) }}</p>
        <h1 class="page-title">Salut {{ accountName }}</h1>
        <RouterLink to="/compte" class="account" aria-label="Mon compte">
          <AppIcon name="person" />
        </RouterLink>
      </div>
      <div class="meals">
        <MealPlate class="plate" :filled="todayMeals.map((meal) => meal.isLogged)" />
        <ul data-tour="meals">
          <li v-for="meal in todayMeals" :key="meal.label">
            <button
              type="button"
              class="name"
              :class="{ logged: meal.isLogged }"
              :aria-label="`${meal.label}, ${meal.isLogged ? meal.kcal : 'à noter'}`"
              @click="meal.open"
            >
              <strong>{{ meal.label }}</strong>
              <span v-if="meal.isLogged">{{ meal.kcal }}</span>
            </button>
            <button
              v-if="!meal.isLogged"
              type="button"
              class="log"
              :aria-label="meal.buttonHint"
              @click="meal.log"
            >
              {{ meal.buttonLabel }}
            </button>
          </li>
        </ul>
      </div>
      <EntryMessage />
    </section>
    <section class="content below">
      <div class="columns two gauges">
        <div v-for="gauge in gauges" :key="gauge.label" class="stack gauge">
          <span class="muted">{{ gauge.label }}</span>
          <span class="value">
            <strong class="big-number">{{ formatNumber(gauge.value) }}</strong>
            <span class="muted">
              {{ gauge.target ? `/ ${formatNumber(gauge.target)}` : '' }} {{ gauge.unit }}
            </span>
          </span>
          <ProgressBar
            :percent="gauge.target ? (gauge.value / gauge.target) * 100 : 0"
            :color="gauge.color"
          />
        </div>
      </div>
      <button v-if="!isSetupComplete" type="button" class="link-button" @click="openSetup">
        Plus que {{ plural(pending.length, 'question') }} pour finir tes réglages
      </button>
      <CoachCard />
      <button type="button" class="button" @click="openMode('slip')">
        J’ai fait un écart, voir l’impact
      </button>
    </section>
  </div>
</template>

<style scoped>
.top {
  position: relative;
  overflow: hidden;
  padding: max(26px, env(safe-area-inset-top)) var(--marge) 18px;
  display: flex;
  flex-direction: column;
  gap: var(--espace-7);
}
.date {
  margin-bottom: 2px;
  font-size: 15px;
  font-weight: 500;
}
.page-title {
  padding-right: 56px;
  overflow-wrap: anywhere;
}
.account {
  position: absolute;
  right: var(--marge);
  top: max(18px, env(safe-area-inset-top));
  width: 44px;
  height: 44px;
  border-radius: var(--rayon-bouton);
  background: var(--blanc);
  display: grid;
  place-items: center;
}
.meals {
  position: relative;
  height: 318px;
}
.plate {
  position: absolute;
  right: calc(-1 * var(--marge));
  top: -36px;
  width: 186px;
  height: 372px;
}
ul {
  position: absolute;
  inset: 0 auto 0 0;
  width: 176px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
li {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}
.name {
  position: relative;
  min-height: 34px;
  text-align: left;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 2px;
  font-size: 15px;
  font-weight: 500;
}
/* Zone tactile de 44 px sans changer la composition. */
.name:not(.logged)::after {
  content: '';
  position: absolute;
  inset: -5px 0;
}
.name.logged {
  min-height: 56px;
}
.name strong {
  font-size: 18px;
  font-weight: 600;
  line-height: 1.05;
}
.log {
  min-height: 44px;
  padding: 0 14px;
  border-radius: var(--rayon-bouton);
  background: var(--action);
  color: var(--action-texte);
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
}
.below {
  padding-bottom: 16px;
  gap: 16px;
}
.link-button {
  align-self: flex-start;
  text-align: left;
}
.gauges {
  gap: 20px;
}
.gauge {
  gap: 6px;
}
.value {
  display: flex;
  align-items: baseline;
  gap: 5px;
}
</style>

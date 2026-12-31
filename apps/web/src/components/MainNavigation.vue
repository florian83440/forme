<script setup lang="ts">
import { openMealEditor } from '@/composables/useMealEditor'
import { isWide } from '@/composables/useLayout'
import AppIcon from './AppIcon.vue'

const TABS = [
  { id: 'today', label: 'Aujourd’hui', icon: 'home', to: '/' },
  { id: 'add', label: 'Noter', icon: 'plus', to: '/noter' },
  { id: 'sport', label: 'Sport', icon: 'sport', to: '/sport' },
  { id: 'review', label: 'Bilan', icon: 'bars', to: '/bilan' },
] as const
const SECTIONS = [
  { id: 'today', label: 'Aujourd’hui', icon: 'home', to: '/' },
  { id: 'week', label: 'Semaine', icon: 'calendar', to: '/sport' },
  { id: 'gym', label: 'Séance', icon: 'sport', to: '/seance' },
  { id: 'track', label: 'Suivi', icon: 'trend', to: '/sport/charge' },
  { id: 'review', label: 'Bilan', icon: 'bars', to: '/bilan' },
] as const
</script>

<template>
  <nav v-if="isWide" class="side" aria-label="Navigation principale">
    <div class="brand label">Forme</div>
    <RouterLink
      v-for="item in SECTIONS"
      :key="item.id"
      :to="item.to"
      :title="item.label"
      :aria-current="$route.meta.section === item.id ? 'page' : undefined"
    >
      <AppIcon :name="item.icon" />
      <span class="label">{{ item.label }}</span>
    </RouterLink>
    <RouterLink
      to="/compte"
      class="account"
      title="Mon compte"
      :aria-current="$route.meta.section === 'account' ? 'page' : undefined"
    >
      <AppIcon name="person" />
      <span class="label">Mon compte</span>
    </RouterLink>
  </nav>
  <nav v-else class="bottom" aria-label="Navigation principale">
    <RouterLink
      v-for="item in TABS"
      :key="item.id"
      :to="item.to"
      :aria-current="$route.meta.tab === item.id ? 'page' : undefined"
      @click="item.id === 'add' && openMealEditor()"
    >
      <AppIcon :name="item.icon" :stroke="$route.meta.tab === item.id ? 2.8 : 2" />
      <span>{{ item.label }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
a {
  text-decoration: none;
  display: flex;
  align-items: center;
  font-weight: 500;
}
a[aria-current] {
  font-weight: 600;
}
.bottom {
  flex: none;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  padding: 6px 8px max(14px, env(safe-area-inset-bottom));
  border-top: 1px solid var(--ligne);
  background: var(--blanc);
}
.bottom a {
  min-height: 52px;
  flex-direction: column;
  justify-content: center;
  gap: 3px;
  font-size: 13px;
  color: var(--texte-doux);
}
.bottom a[aria-current] {
  color: var(--charbon);
}
.side {
  flex: none;
  width: 212px;
  padding: 26px 14px 18px;
  border-right: 1px solid var(--ligne);
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.side a {
  min-height: 48px;
  padding: 0 12px;
  border-radius: var(--rayon-bouton);
  gap: 12px;
}
.side a[aria-current] {
  background: var(--action);
  color: var(--action-texte);
}
.bottom a[aria-current] :deep(svg) {
  color: var(--sport-accent);
}
.brand {
  letter-spacing: -0.03em;
  padding: 0 12px 22px;
  font-weight: 600;
  font-size: 22px;
  line-height: 1.1;
}
.side .account {
  margin-top: auto;
}
@media (max-width: 1400px) {
  .side {
    width: 76px;
  }
  .label {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
}
</style>

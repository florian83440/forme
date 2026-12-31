<script setup lang="ts">
import { computed, onBeforeUnmount } from 'vue'
import LoadBars from '@/components/LoadBars.vue'
import SportTally from '@/components/SportTally.vue'
import WeekColumns from '@/components/WeekColumns.vue'
import WeekSwitcher from '@/components/WeekSwitcher.vue'
import ZoneList from '@/components/ZoneList.vue'
import { bodyTitle } from '@/composables/useBody'
import { shownSessions, weekOffset } from '@/composables/useTraining'

const doneCount = computed(() => shownSessions.value.filter((session) => session.isDone).length)
onBeforeUnmount(() => {
  weekOffset.value = 0
})
</script>

<template>
  <div class="scroll">
    <header>
      <div class="between">
        <h1 class="page-title">Ta semaine de sport</h1>
        <p>
          <strong>{{ doneCount }}</strong> / {{ shownSessions.length }} séances
        </p>
      </div>
      <SportTally />
    </header>
    <div class="content">
      <WeekSwitcher />
      <WeekColumns data-tour="add-session" />
      <div class="columns two details">
        <LoadBars />
        <section class="stack">
          <div class="between">
            <h2 class="section-title">{{ bodyTitle }}</h2>
            <RouterLink to="/sport/charge" class="more">Voir le suivi</RouterLink>
          </div>
          <ZoneList />
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
header {
  padding: 26px 32px 24px;
  background: var(--sport);
  color: var(--sport-texte);
  display: flex;
  flex-direction: column;
  gap: 22px;
}
header strong {
  font-size: 36px;
  font-weight: 600;
  line-height: 1;
}
.details {
  margin-top: 10px;
  gap: 40px;
}
.more {
  flex: none;
  font-weight: 600;
  text-underline-offset: 3px;
}
</style>

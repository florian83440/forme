<script setup lang="ts">
import { computed } from 'vue'
import { allSports } from '@/composables/useSports'
import { shownSessions } from '@/composables/useTraining'

const tally = computed(() =>
  allSports.value.flatMap(({ id, name, isActive }) => {
    const sessions = shownSessions.value.filter((session) => session.sport === id)
    // Un sport retiré reste compté les semaines où il a servi.
    if (!isActive && !sessions.length) return []
    return {
      id,
      name,
      marks: sessions.length ? sessions.map((session) => session.isDone) : [false],
      label: `${name} : ${sessions.filter((session) => session.isDone).length} faites sur ${sessions.length}`,
    }
  }),
)
</script>

<template>
  <ul v-if="tally.length">
    <li v-for="sport in tally" :key="sport.id" :aria-label="sport.label">
      <span class="name">{{ sport.name }}</span>
      <span class="marks">
        <span v-for="(isDone, index) in sport.marks" :key="index" :class="{ done: isDone }" />
      </span>
    </li>
  </ul>
</template>

<style scoped>
ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(76px, 1fr));
  gap: 12px;
}
li {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.name {
  font-size: 14px;
  line-height: 1.2;
  overflow-wrap: anywhere;
  font-weight: 600;
}
.marks {
  margin-top: 6px;
  display: flex;
  gap: 4px;
}
.marks > span {
  flex: 1 1 0;
  height: 6px;
  border-radius: var(--rayon-jauge);
  background: var(--sport-profond);
}
.marks > .done {
  background: var(--sport-vif);
}
</style>

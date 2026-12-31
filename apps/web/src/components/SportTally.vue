<script setup lang="ts">
import { computed } from 'vue'
import { shownSessions } from '@/composables/useTraining'
import { SPORTS } from '@/domain/sports'

const tally = computed(() =>
  SPORTS.map(({ id, short }) => {
    const sessions = shownSessions.value.filter((session) => session.sport === id)
    return {
      short,
      marks: sessions.length ? sessions.map((session) => session.isDone) : [false],
      label: `${short} : ${sessions.filter((session) => session.isDone).length} faites sur ${sessions.length}`,
    }
  }),
)
</script>

<template>
  <ul class="columns four">
    <li v-for="sport in tally" :key="sport.short" :aria-label="sport.label">
      <span class="name">{{ sport.short }}</span>
      <span class="marks">
        <span v-for="(isDone, index) in sport.marks" :key="index" :class="{ done: isDone }" />
      </span>
    </li>
  </ul>
</template>

<style scoped>
ul {
  gap: 12px;
}
.name {
  font-size: 14px;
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

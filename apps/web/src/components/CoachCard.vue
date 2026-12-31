<script setup lang="ts">
import { coachCard } from '@/composables/useCoach'
</script>

<template>
  <section class="coach" aria-label="Séance du jour">
    <div class="texts">
      <h2>{{ coachCard.title }}</h2>
      <p class="note">{{ coachCard.text }}</p>
    </div>
    <button type="button" @click="coachCard.run">{{ coachCard.action }}</button>
  </section>
</template>

<style scoped>
.coach {
  padding: 14px 14px 14px 18px;
  border-radius: var(--rayon-carte);
  background: var(--sport);
  color: var(--sport-texte);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
h2 {
  font-size: 18px;
}
button {
  flex: none;
  min-height: 48px;
  padding: 0 18px;
  border-radius: var(--rayon-bouton);
  background: var(--sport-vif);
  color: var(--charbon);
  font-weight: 600;
}
</style>

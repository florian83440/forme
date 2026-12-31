<script setup lang="ts">
import BodySection from '@/components/BodySection.vue'
import ExerciseProgress from '@/components/ExerciseProgress.vue'
import FitnessSection from '@/components/FitnessSection.vue'
import LoadBars from '@/components/LoadBars.vue'
</script>

<template>
  <div class="scroll">
    <header><h1 class="page-title">Suivi de l’entraînement</h1></header>
    <div class="layout">
      <div>
        <FitnessSection :height="250" />
        <ExerciseProgress />
      </div>
      <div>
        <BodySection :height="380" />
        <LoadBars has-details />
      </div>
    </div>
  </div>
</template>

<style scoped>
header {
  padding: 26px 32px 24px;
  background: var(--sport);
  color: var(--sport-texte);
}
.layout {
  padding: 26px 32px 30px;
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
  align-items: start;
  gap: 48px;
}
.layout > div {
  display: flex;
  flex-direction: column;
  gap: 36px;
}
</style>

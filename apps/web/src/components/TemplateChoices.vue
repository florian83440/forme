<script setup lang="ts">
import { computed } from 'vue'
import { templates } from '@/composables/useTemplates'
import { startFromTemplate } from '@/composables/useTraining'
import { describeExercises } from '@/domain/sessionText'

const choices = computed(() => templates.value.filter(({ exercises }) => exercises.length))
</script>

<template>
  <section v-if="choices.length" class="choices">
    <h2 class="section-title">Partir d’une séance type</h2>
    <ul>
      <li v-for="template in choices" :key="template.id" class="list-row">
        <span class="texts">
          <strong>{{ template.name }}</strong>
          <span class="muted">{{ describeExercises(template.exercises) }}</span>
        </span>
        <button
          type="button"
          class="button compact"
          :aria-label="`Démarrer, ${template.name}`"
          @click="startFromTemplate(template.exercises)"
        >
          Démarrer
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.choices {
  width: 100%;
}
</style>

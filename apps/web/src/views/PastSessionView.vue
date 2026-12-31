<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ExerciseListEditor from '@/components/ExerciseListEditor.vue'
import ScreenHeader from '@/components/ScreenHeader.vue'
import { templates } from '@/composables/useTemplates'
import { sessions, updatePastExercises } from '@/composables/useTraining'
import { formatLongDate } from '@/domain/dates'
import { withAllSets } from '@/domain/exercises'
import { formatDuration, upperFirst } from '@/domain/format'
import { describeExercises } from '@/domain/sessionText'

const WEEK_PATH = '/sport'

const route = useRoute()
const router = useRouter()
const session = computed(
  () =>
    sessions.value.find(
      ({ id, sport, isDone }) => id === route.params.id && sport === 'gym' && isDone,
    ) ?? null,
)
const choices = computed(() => templates.value.filter(({ exercises }) => exercises.length))
</script>

<template>
  <div class="screen">
    <ScreenHeader
      title="Séance faite"
      tone="sport"
      is-main
      has-back
      @back="router.push(WEEK_PATH)"
    >
      <p v-if="session" class="note date">
        {{ upperFirst(formatLongDate(session.date)) }}, {{ formatDuration(session.minutes) }}
      </p>
    </ScreenHeader>
    <div v-if="!session" class="scroll content">
      <p class="info">Cette séance n’existe plus. Reviens à ta semaine pour en choisir une.</p>
    </div>
    <template v-else>
      <div class="scroll content">
        <section v-if="!session.exercises.length && choices.length">
          <h2 class="section-title">Remplir avec une séance type</h2>
          <ul>
            <li v-for="template in choices" :key="template.id" class="list-row">
              <span class="texts">
                <strong>{{ template.name }}</strong>
                <span class="muted">{{ describeExercises(template.exercises) }}</span>
              </span>
              <button
                type="button"
                class="button compact"
                :aria-label="`Remplir avec ${template.name}`"
                @click="updatePastExercises(session.id, withAllSets(template.exercises, true))"
              >
                Remplir
              </button>
            </li>
          </ul>
        </section>
        <ExerciseListEditor
          :exercises="session.exercises"
          has-done-sets
          @change="updatePastExercises(session.id, $event)"
        />
        <p class="small">Tes changements s’enregistrent tout seuls.</p>
      </div>
      <div class="footer">
        <button type="button" class="button primary main" @click="router.push(WEEK_PATH)">
          Revenir à ma semaine
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
/* Aligne la date sur le contenu : l’en-tête a une marge réduite pour la flèche. */
.date {
  padding-left: 8px;
}
@media (min-width: 1180px) {
  .date {
    padding-left: 20px;
  }
}
</style>

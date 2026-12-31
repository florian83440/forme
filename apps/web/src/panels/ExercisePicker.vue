<script setup lang="ts">
import { ZONE_IDS, type ZoneId } from '@forme/shared'
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'
import ExerciseThumbnail from '@/components/ExerciseThumbnail.vue'
import ScreenHeader from '@/components/ScreenHeader.vue'
import { useExerciseTarget } from '@/composables/useExerciseTarget'
import { isWide } from '@/composables/useLayout'
import { templates } from '@/composables/useTemplates'
import { sessions } from '@/composables/useTraining'
import { customExercises, LIBRARY, matchesExercise } from '@/domain/exercises'
import { joinNames, normalizeText, upperFirst } from '@/domain/format'
import { ZONE_NAMES } from '@/domain/zones'

const MIN_NAME_LENGTH = 2

const router = useRouter()
const target = useExerciseTarget()
const query = ref('')

const all = computed(() => [
  ...customExercises([...sessions.value, ...templates.value]).map(({ name, zone }) => ({
    name,
    zones: { [zone]: 3 },
    zone: zone as ZoneId | null,
  })),
  ...LIBRARY.map(({ name, zones }) => ({ name, zones, zone: null })),
])
const matches = computed(() =>
  all.value.filter(({ name, zones }) => matchesExercise(name, zones, query.value)),
)
const newName = computed(() => upperFirst(query.value.trim()))
const canCreate = computed(
  () =>
    newName.value.length >= MIN_NAME_LENGTH &&
    !all.value.some(({ name }) => normalizeText(name) === normalizeText(newName.value)),
)
const zoneNames = (zones: object) =>
  joinNames((Object.keys(zones) as ZoneId[]).map((zone) => ZONE_NAMES[zone]))

async function add(name: string, zone: ZoneId | null) {
  const { add: addToTarget, path } = target.value
  await addToTarget(name, zone)
  query.value = ''
  if (!isWide.value) await router.push(path)
}
</script>

<template>
  <div class="screen">
    <ScreenHeader
      title="Ajouter un exercice"
      tone="sport"
      :has-back="!isWide"
      @back="router.push(target.path)"
    />
    <div class="search">
      <label for="exercise-search" class="sr-only">Chercher un exercice ou un muscle</label>
      <input
        id="exercise-search"
        v-model="query"
        class="input"
        type="search"
        autocomplete="off"
        maxlength="100"
        placeholder="Squat, dos, biceps…"
      />
    </div>
    <div class="scroll results">
      <ul>
        <li v-for="exercise in matches" :key="exercise.name">
          <button type="button" class="list-row" @click="add(exercise.name, exercise.zone)">
            <ExerciseThumbnail :name="exercise.name" />
            <span class="texts">
              <strong>{{ exercise.name }}</strong>
              <span class="muted">{{ zoneNames(exercise.zones) }}</span>
            </span>
            <span class="plus"><AppIcon name="plus" :stroke="2.6" /></span>
          </button>
        </li>
      </ul>
      <p v-if="!matches.length" class="note">Aucun exercice à ce nom. Tu peux le créer.</p>
      <section v-if="canCreate" class="stack create">
        <h2 class="section-title">Créer « {{ newName }} »</h2>
        <p class="note">Quelle zone travaille le plus ?</p>
        <div class="columns two">
          <button
            v-for="zone in ZONE_IDS"
            :key="zone"
            type="button"
            class="option"
            @click="add(newName, zone)"
          >
            {{ ZONE_NAMES[zone] }}
          </button>
        </div>
      </section>
      <p class="small">Dessins : Everkinetic, Workout Guide, CC BY-SA</p>
    </div>
  </div>
</template>

<style scoped>
.search {
  padding: 14px var(--marge) 10px;
}
.results {
  padding: 0 var(--marge) 16px;
}
.list-row {
  min-height: 76px;
}
.plus {
  flex: none;
  width: 36px;
  height: 36px;
  border-radius: var(--rayon-champ);
  background: var(--fond-doux);
  display: grid;
  place-items: center;
}
.create {
  padding: 16px 0;
}
.small {
  margin-top: 14px;
}
</style>

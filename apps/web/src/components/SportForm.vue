<script setup lang="ts">
import { MAX_SPORT_NAME_LENGTH, ZONE_IDS, type ZoneId } from '@forme/shared'
import { computed, ref } from 'vue'
import { findSport, isNameTaken, savedZones, saveSportDetails } from '@/composables/useSports'
import { errorMessage } from '@/data/api'
import { ZONE_NAMES } from '@/domain/zones'

/** Crée un sport, ou modifie celui de l'id donné. */
const props = defineProps<{ sportId: string | null }>()
const emit = defineEmits<{ close: [] }>()

const sport = props.sportId === null ? null : findSport(props.sportId)
const firstZones = sport ? ZONE_IDS.filter((zone) => sport.shares[zone]) : []

const name = ref(sport?.name ?? '')
const hasDistance = ref(sport?.hasDistance ?? false)
const zones = ref<ZoneId[]>([...firstZones])
const problem = ref('')
const isSaving = ref(false)

const hasSameZones = computed(
  () =>
    zones.value.length === firstZones.length &&
    zones.value.every((zone) => firstZones.includes(zone)),
)
function toggleZone(zone: ZoneId) {
  zones.value = zones.value.includes(zone)
    ? zones.value.filter((other) => other !== zone)
    : [...zones.value, zone]
}

async function save() {
  const trimmed = name.value.trim()
  if (!trimmed) problem.value = 'Donne un nom à ce sport.'
  else if (isNameTaken(trimmed, props.sportId)) problem.value = 'Tu as déjà un sport de ce nom.'
  else problem.value = ''
  if (problem.value || isSaving.value) return
  isSaving.value = true
  try {
    // Zones inchangées : le sport garde la répartition précise du catalogue.
    const kept = sport && hasSameZones.value ? savedZones(sport.id) : null
    const picked = zones.value.length ? zones.value : null
    await saveSportDetails(props.sportId, {
      name: trimmed,
      hasDistance: hasDistance.value,
      zones: sport && hasSameZones.value ? kept : picked,
    })
    emit('close')
  } catch (error) {
    problem.value = errorMessage(error)
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <form class="card stack" novalidate @submit.prevent.stop="save">
    <label class="field">
      Nom du sport
      <input
        v-model="name"
        class="input"
        autocomplete="off"
        placeholder="Handball"
        :maxlength="MAX_SPORT_NAME_LENGTH"
        :aria-invalid="problem !== ''"
        :aria-describedby="problem ? 'sport-problem' : undefined"
      />
    </label>
    <p v-if="problem" id="sport-problem" class="error" role="alert">{{ problem }}</p>
    <label class="check">
      <input v-model="hasDistance" type="checkbox" />
      Je note aussi la distance
    </label>
    <strong id="sport-zones">Il fait travailler</strong>
    <div class="zones" role="group" aria-labelledby="sport-zones">
      <button
        v-for="zone in ZONE_IDS"
        :key="zone"
        type="button"
        class="option"
        :aria-pressed="zones.includes(zone)"
        @click="toggleZone(zone)"
      >
        {{ ZONE_NAMES[zone] }}
      </button>
    </div>
    <p class="small">Sert à estimer ta fatigue par muscle. Sans choix : tout le corps.</p>
    <div class="columns two">
      <button type="button" class="button compact" @click="emit('close')">Annuler</button>
      <button type="submit" class="button primary compact" :disabled="isSaving">
        {{ sport ? 'Enregistrer' : 'Ajouter ce sport' }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.input {
  background: var(--blanc);
}
.check {
  min-height: 44px;
  display: flex;
  align-items: center;
  gap: 8px;
}
.check input {
  width: 20px;
  height: 20px;
  accent-color: var(--charbon);
}
.zones {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.zones .option {
  padding: 0 14px;
}
</style>

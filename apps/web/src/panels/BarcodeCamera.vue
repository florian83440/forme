<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useBarcodeReader } from '@/composables/useBarcodeReader'

const emit = defineEmits<{ found: [barcode: string]; manual: [] }>()

const video = ref<HTMLVideoElement | null>(null)
const typedCode = ref('')
const problem = ref('')
const { cameraState, startCamera, readPhoto } = useBarcodeReader(video, (barcode) =>
  emit('found', barcode),
)
onMounted(startCamera)

const MESSAGES = {
  starting: 'Ouverture de la caméra…',
  live: 'Place le code-barres dans le cadre. Il est lu tout seul.',
  refused: 'La caméra est bloquée. Autorise-la dans les réglages, ou prends une photo du code.',
  unavailable: 'La caméra ne s’ouvre pas ici. Prends une photo du code, ou tape son numéro.',
} as const

async function handlePhoto(event: Event) {
  const input = event.target as HTMLInputElement
  const photo = input.files?.[0]
  input.value = ''
  if (!photo) return
  problem.value = ''
  try {
    const barcode = await readPhoto(photo)
    if (barcode) emit('found', barcode)
    else problem.value = 'Pas de code lisible sur cette photo. Rapproche-toi, ou tape le numéro.'
  } catch (error) {
    console.error('Photo illisible', error)
    problem.value = 'Cette photo ne s’ouvre pas. Tape le numéro du code.'
  }
}
function submitCode() {
  const barcode = typedCode.value.replace(/\s/g, '')
  if (/^\d{8,14}$/.test(barcode)) emit('found', barcode)
  else problem.value = 'Un code-barres compte 8 à 14 chiffres.'
}
</script>

<template>
  <div class="viewer">
    <video v-show="cameraState === 'live'" ref="video" muted playsinline />
    <svg v-if="cameraState === 'live'" viewBox="0 0 270 190" aria-hidden="true">
      <path
        d="M4 40V20A16 16 0 0 1 20 4h20M230 4h20a16 16 0 0 1 16 16v20M266 150v20a16 16 0 0 1-16 16h-20M40 186H20a16 16 0 0 1-16-16v-20"
        fill="none"
        stroke="var(--sport-vif)"
        stroke-width="5"
        stroke-linecap="round"
      />
    </svg>
    <p role="status">{{ MESSAGES[cameraState] }}</p>
  </div>
  <div class="actions">
    <form class="between" novalidate @submit.prevent="submitCode">
      <label for="barcode" class="sr-only">Numéro du code-barres</label>
      <input
        id="barcode"
        v-model="typedCode"
        class="input"
        inputmode="numeric"
        autocomplete="off"
        placeholder="Numéro du code"
        :aria-describedby="problem ? 'barcode-problem' : undefined"
      />
      <button type="submit" class="button compact">Chercher</button>
    </form>
    <p v-if="problem" id="barcode-problem" class="error" role="alert">{{ problem }}</p>
    <label class="button photo">
      Prendre une photo du code
      <input type="file" accept="image/*" capture="environment" class="sr-only" @change="handlePhoto" />
    </label>
    <button type="button" class="button" @click="emit('manual')">Saisir l’étiquette</button>
  </div>
</template>

<style scoped>
.viewer {
  position: relative;
  flex: 1 1 0;
  min-height: 180px;
  overflow: hidden;
  background: var(--charbon);
  color: var(--blanc);
  display: flex;
  align-items: center;
  justify-content: center;
}
video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
svg {
  position: relative;
  width: 70%;
  max-width: 270px;
}
p[role='status'] {
  position: absolute;
  left: 20px;
  right: 20px;
  bottom: 16px;
  padding: 8px 14px;
  border-radius: var(--rayon-champ);
  background: var(--charbon);
  text-align: center;
}
.actions {
  flex: none;
  padding: 14px var(--marge);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.photo {
  display: grid;
  place-items: center;
  cursor: pointer;
}
.photo:focus-within {
  outline: 3px solid var(--charbon);
  outline-offset: 2px;
}
</style>

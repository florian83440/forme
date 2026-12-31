<script setup lang="ts">
import type { ProductLookup } from '@forme/shared'
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import ScreenHeader from '@/components/ScreenHeader.vue'
import { editorDraft, editorSlot } from '@/composables/useMealEditor'
import { addUsual, usualsOf } from '@/composables/useNutrition'
import { ApiError, callApi } from '@/data/api'
import { findRecord, saveRecord } from '@/data/records'
import { formatKcal, parsePositive, toFieldText } from '@/domain/format'
import { SLOTS } from '@/domain/nutrition'
import BarcodeCamera from './BarcodeCamera.vue'

type Step = 'camera' | 'searching' | 'known' | 'found' | 'manual'

const DEFAULT_GRAMS = '100'
const MAX_KCAL_100G = 900
const MAX_PROTEIN_100G = 100
const MAX_NAME_LENGTH = 150

const router = useRouter()
const step = ref<Step>('camera')
const problem = ref('')
const isSaving = ref(false)
const form = reactive({ barcode: '', name: '', kcal: '', protein: '', grams: DEFAULT_GRAMS })

const isForm = computed(() => ['known', 'found', 'manual'].includes(step.value))
const title = computed(() => {
  if (step.value === 'camera' || step.value === 'searching') return 'Scanner un produit'
  return step.value === 'manual' ? 'Saisir l’étiquette' : 'Produit trouvé'
})
const HELP = {
  known: 'Tu connais déjà ce produit. Vérifie juste la quantité.',
  found: 'Vérifie avec l’étiquette, tu peux tout corriger.',
  manual: 'Recopie les valeurs au dos du paquet. Tu ne le fais qu’une fois.',
} as const
const help = computed(() => HELP[step.value as keyof typeof HELP] ?? '')

const numberField = (value: number | null) =>
  value === null ? '' : value === 0 ? '0' : toFieldText(value)

function fill(product: ProductLookup, nextStep: Step) {
  Object.assign(form, {
    barcode: product.barcode,
    name: product.name,
    // Une valeur absente reste vide : ce n'est pas zéro.
    kcal: numberField(product.kcal100g),
    protein: numberField(product.protein100g),
    grams: product.portionG ? toFieldText(product.portionG) : DEFAULT_GRAMS,
  })
  step.value = nextStep
}
function openManual(barcode = '', reason = '') {
  problem.value = reason
  fill({ barcode, name: '', kcal100g: null, protein100g: null, portionG: null }, 'manual')
}

async function lookUp(barcode: string) {
  problem.value = ''
  const known = findRecord('product', barcode)
  if (known) return fill(known, 'known')
  step.value = 'searching'
  try {
    fill(await callApi<ProductLookup>('GET', `/products/${barcode}`), 'found')
  } catch (error) {
    const isUnknown = error instanceof ApiError && error.status === 404
    openManual(
      barcode,
      isUnknown
        ? 'Ce produit n’est pas dans la base.'
        : 'La base de produits ne répond pas. Recopie l’étiquette, l’app s’en souviendra.',
    )
  }
}

const grams = computed(() => parsePositive(form.grams))
const kcal = computed(() => Math.round((parsePositive(form.kcal) * grams.value) / 100))
const protein = computed(() => Math.round((parsePositive(form.protein) * grams.value) / 100))
const isTooHigh = computed(
  () =>
    parsePositive(form.kcal) > MAX_KCAL_100G || parsePositive(form.protein) > MAX_PROTEIN_100G,
)
const isComplete = computed(
  () =>
    form.name.trim() !== '' &&
    /\d/.test(form.kcal) &&
    /\d/.test(form.protein) &&
    grams.value > 0 &&
    grams.value <= 5000 &&
    !isTooHigh.value,
)

function goBack() {
  if (step.value === 'camera') void router.push('/noter')
  else step.value = 'camera'
}

async function save() {
  if (!isComplete.value || isSaving.value) return
  isSaving.value = true
  try {
    const name = form.name.trim().slice(0, MAX_NAME_LENGTH)
    if (form.barcode) {
      await saveRecord('product', form.barcode, {
        barcode: form.barcode,
        name,
        kcal100g: parsePositive(form.kcal),
        protein100g: parsePositive(form.protein),
        portionG: grams.value,
      })
    }
    const usualName = `${name}, ${toFieldText(grams.value)} g`
    const totals = { kcal: kcal.value, protein: protein.value }
    const same = usualsOf(editorSlot.value).find(
      (usual) =>
        usual.name === usualName && usual.kcal === totals.kcal && usual.protein === totals.protein,
    )
    const usualId = same?.id ?? (await addUsual(editorSlot.value, usualName, totals))
    const others = editorDraft.value.items.filter((item) => item.usualId !== usualId)
    editorDraft.value = {
      ...editorDraft.value,
      estimate: null,
      items: [...others, { usualId, name: usualName, ...totals }],
    }
    await router.push('/noter')
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <div class="screen">
    <ScreenHeader :title="title" tone="nutrition" has-back @back="goBack" />
    <BarcodeCamera v-if="step === 'camera'" @found="lookUp" @manual="openManual()" />
    <p v-else-if="step === 'searching'" class="content" role="status">Recherche du produit…</p>
    <form v-else-if="isForm" class="screen" @submit.prevent="save">
      <div class="scroll content">
        <p v-if="problem" class="info" role="status">{{ problem }}</p>
        <p class="muted">{{ help }}</p>
        <label class="field">
          Produit
          <input
            v-model="form.name"
            class="input"
            autocomplete="off"
            maxlength="150"
            placeholder="Nom du produit"
          />
        </label>
        <div class="columns two">
          <label class="field">
            Calories (kcal)
            <input v-model="form.kcal" class="input" inputmode="decimal" autocomplete="off" />
            <span class="muted">pour 100 g</span>
          </label>
          <label class="field">
            Protéines (g)
            <input v-model="form.protein" class="input" inputmode="decimal" autocomplete="off" />
            <span class="muted">pour 100 g</span>
          </label>
        </div>
        <p v-if="isTooHigh" class="error" role="alert">
          Ces valeurs dépassent le maximum possible pour 100 g. Vérifie l’étiquette.
        </p>
        <div class="between">
          <label for="scan-grams" class="section-title">Quantité mangée</label>
          <span class="between">
            <input
              id="scan-grams"
              v-model="form.grams"
              class="input grams"
              inputmode="decimal"
              autocomplete="off"
            />
            g
          </span>
        </div>
        <div class="card" aria-live="polite">
          <strong class="section-title">{{ formatKcal(kcal) }}</strong>
          <p class="note">{{ protein }} g de protéines</p>
        </div>
        <p class="muted">
          Le produit reste dans tes habituels. La prochaine fois, un geste suffit.
        </p>
        <p v-if="step === 'found'" class="small">
          Source :
          <a :href="`https://fr.openfoodfacts.org/produit/${form.barcode}`" rel="noopener"
            >Open Food Facts</a
          >, licence ODbL. Données remplies par des volontaires.
        </p>
      </div>
      <div class="footer">
        <button type="submit" class="button primary main" :disabled="!isComplete || isSaving">
          {{ isComplete ? `Ajouter ${SLOTS[editorSlot]!.to}` : 'Complète le produit' }}
        </button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.grams {
  width: 100px;
  text-align: right;
  font-weight: 600;
}
</style>

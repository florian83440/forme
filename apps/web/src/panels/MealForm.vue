<script setup lang="ts">
import type { MealItem } from '@forme/shared'
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'
import {
  closePlannedMeal,
  editorDate,
  editorDraft,
  editorSlot,
  existingMeal,
  isPlanning,
  nextFreeSlot,
  prepareMeal,
} from '@/composables/useMealEditor'
import {
  addExampleUsuals,
  addUsual,
  lastEntry,
  logMeal,
  planMeal,
  removeMeal,
  removeUsual,
  unplanMeal,
  usualsOf,
} from '@/composables/useNutrition'
import { today } from '@/composables/useToday'
import { parseMealText, type FoodLine } from '@/domain/foodParser'
import { formatKcal, joinNames, normalizeText } from '@/domain/format'
import { draftTotals, ESTIMATES, isDraftEmpty, SLOTS, sumTotals } from '@/domain/nutrition'

const ESTIMATE_RADII = [5, 9, 13]
const MAX_NAME_LENGTH = 200

const router = useRouter()
const isManaging = ref(false)
const isSaving = ref(false)

const slot = computed(() => SLOTS[editorSlot.value]!)
const draft = computed(() => editorDraft.value)
const lines = computed(() => parseMealText(draft.value.text, draft.value.cookedChoices))
const knownLines = computed(() => lines.value.filter((line) => line.name))
const isEmpty = computed(() => isDraftEmpty(draft.value))
const totals = computed(() => draftTotals(editorSlot.value, draft.value))

watch(editorSlot, () => {
  isManaging.value = false
})

function describeLine(line: FoodLine): string {
  if (!line.name) return 'Pas reconnu, non compté'
  const guess = line.isPortionGuessed ? ' (portion moyenne)' : ''
  const average = line.isFromCiqual ? '' : ' (valeur moyenne)'
  return `${formatKcal(line.kcal)} · ${line.protein} g de protéines${guess}${average}`
}
function titleOf(line: FoodLine): string {
  if (!line.name) return `« ${line.raw} »`
  if (line.pieces === null) return `${line.name}, ${line.grams} g`
  return `${line.name}, ${line.pieces} × ${Math.round(line.grams / (line.pieces || 1))} g`
}

function write(text: string) {
  editorDraft.value = { ...draft.value, text, estimate: null }
}
function toggleCooked(line: FoodLine) {
  editorDraft.value = {
    ...draft.value,
    cookedChoices: { ...draft.value.cookedChoices, [line.name!]: !line.isCooked },
  }
}

const slotUsuals = computed(() => usualsOf(editorSlot.value))
/** Les habituels du moment, plus ceux du repas qui ont été supprimés depuis. */
const choices = computed<MealItem[]>(() => {
  const saved = slotUsuals.value.map(({ id, name, kcal, protein }) => ({
    usualId: id,
    name,
    kcal,
    protein,
  }))
  const ids = new Set(saved.map((choice) => choice.usualId))
  return [...saved, ...draft.value.items.filter((item) => !ids.has(item.usualId))]
})
/** Un texte sans chiffre sert aussi à chercher dans les habituels. */
const searchWords = computed(() =>
  /\d/.test(draft.value.text) ? '' : normalizeText(draft.value.text),
)
const matches = computed(() =>
  choices.value.filter((choice) => normalizeText(choice.name).includes(searchWords.value)),
)
const shownChoices = computed(() => (matches.value.length ? matches.value : choices.value))

const isChosen = (choice: MealItem) =>
  draft.value.items.some((item) => item.usualId === choice.usualId)

function toggleChoice(choice: MealItem) {
  const isSearch = searchWords.value !== '' && matches.value.length > 0
  editorDraft.value = {
    ...draft.value,
    estimate: null,
    text: isSearch ? '' : draft.value.text,
    items: isChosen(choice)
      ? draft.value.items.filter((item) => item.usualId !== choice.usualId)
      : [...draft.value.items, choice],
  }
}

async function keepAsUsual() {
  const name = joinNames(knownLines.value.map((line) => `${line.name} ${line.grams} g`)).slice(
    0,
    MAX_NAME_LENGTH,
  )
  const { kcal, protein } = sumTotals(knownLines.value)
  const usualId = await addUsual(editorSlot.value, name, { kcal, protein })
  editorDraft.value = {
    ...draft.value,
    estimate: null,
    text: '',
    items: [...draft.value.items, { usualId, name, kcal, protein }],
  }
}

function pickEstimate(index: number) {
  editorDraft.value = {
    items: [],
    text: '',
    cookedChoices: {},
    estimate: draft.value.estimate === index ? null : index,
  }
}

const saveLabel = computed(() => {
  if (isEmpty.value) return existingMeal.value ? 'Retirer ce repas' : 'Écris ou choisis un repas'
  const verb = isPlanning.value ? 'Prévoir' : 'Noter'
  return `${verb} ${slot.value.withArticle} · ${formatKcal(totals.value.kcal)}`
})

async function save() {
  if (isSaving.value) return
  isSaving.value = true
  try {
    const date = editorDate.value
    if (isPlanning.value) {
      if (isEmpty.value) await unplanMeal(date, editorSlot.value)
      else await planMeal(date, editorSlot.value, draft.value)
      closePlannedMeal()
      return
    }
    if (isEmpty.value) await removeMeal(date, editorSlot.value)
    else await logMeal(date, editorSlot.value, draft.value)
    // Un autre jour : on enchaîne sur son repas suivant. Aujourd'hui : retour à l'accueil.
    const next = nextFreeSlot(date)
    if (date !== today.value && next !== null && !isEmpty.value) {
      prepareMeal(next, date)
      return
    }
    prepareMeal()
    await router.push('/')
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <form class="screen" @submit.prevent="save">
    <div class="scroll content">
      <p v-if="editorDate !== today && !isPlanning && lastEntry" class="info" role="status">
        {{ lastEntry.message }}
      </p>
      <section class="stack" data-tour="food-text">
        <div class="between">
          <h2 class="section-title"><label for="food-text">Écris ton repas</label></h2>
          <button
            type="button"
            class="button compact scan"
            aria-label="Scanner un code-barres"
            @click="router.push('/scanner')"
          >
            <AppIcon name="scan" :size="20" />Scanner
          </button>
        </div>
        <textarea
          id="food-text"
          class="input"
          rows="2"
          maxlength="1000"
          placeholder="80 g pâtes, 150 g poulet"
          autocapitalize="off"
          spellcheck="false"
          :value="draft.text"
          @input="write(($event.target as HTMLTextAreaElement).value)"
        />
        <ul v-if="lines.length" aria-live="polite">
          <li v-for="(line, index) in lines" :key="index" class="list-row line">
            <span class="texts">
              <strong>{{ titleOf(line) }}</strong>
              <span class="muted">{{ describeLine(line) }}</span>
            </span>
            <button
              v-if="line.canBeCooked"
              type="button"
              class="button compact"
              :aria-label="`${line.name} : pesé ${line.isCooked ? 'cuit' : 'cru'}, changer`"
              @click="toggleCooked(line)"
            >
              {{ line.isCooked ? 'Cuit' : 'Cru' }}
            </button>
          </li>
        </ul>
        <p v-if="knownLines.some((line) => line.isFromCiqual)" class="muted">
          Source : Anses, table Ciqual 2025
        </p>
        <button
          v-if="knownLines.length && /\d/.test(draft.text)"
          type="button"
          class="button compact soft keep"
          @click="keepAsUsual"
        >
          Garder dans mes habituels
        </button>
      </section>

      <section class="stack">
        <div class="between">
          <h2 class="section-title">Tes habituels</h2>
          <button
            v-if="slotUsuals.length"
            type="button"
            class="link-button"
            :aria-pressed="isManaging"
            @click="isManaging = !isManaging"
          >
            {{ isManaging ? 'Terminé' : 'Modifier' }}
          </button>
        </div>
        <div v-if="!choices.length" class="info stack">
          <p>
            Rien pour l’instant. Écris un repas que tu manges souvent, puis garde-le : la
            prochaine fois, un geste suffit.
          </p>
          <button type="button" class="link-button keep" @click="addExampleUsuals(editorSlot)">
            Partir de quelques exemples
          </button>
        </div>
        <ul v-else>
          <li v-for="choice in shownChoices" :key="choice.usualId">
            <div v-if="isManaging" class="list-row">
              <span class="texts">
                <strong>{{ choice.name }}</strong>
                <span class="muted">{{ formatKcal(choice.kcal) }}</span>
              </span>
              <button
                type="button"
                class="button compact"
                :aria-label="`Supprimer ${choice.name} des habituels`"
                @click="removeUsual(choice.usualId)"
              >
                Supprimer
              </button>
            </div>
            <button
              v-else
              type="button"
              class="list-row"
              :aria-pressed="isChosen(choice)"
              @click="toggleChoice(choice)"
            >
              <span class="texts">
                <strong>{{ choice.name }}</strong>
                <span class="muted">
                  {{ formatKcal(choice.kcal) }} · {{ Math.round(choice.protein) }} g de protéines
                </span>
              </span>
              <span class="dot" :class="{ chosen: isChosen(choice) }">
                <AppIcon :name="isChosen(choice) ? 'check' : 'plus'" :stroke="2.4" />
              </span>
            </button>
          </li>
        </ul>
      </section>

      <section class="stack">
        <h2 class="section-title">Autre chose ? Estime.</h2>
        <div class="columns three">
          <button
            v-for="(estimate, index) in ESTIMATES[editorSlot]"
            :key="estimate.label"
            type="button"
            class="option light estimate"
            :aria-pressed="draft.estimate === index"
            @click="pickEstimate(index)"
          >
            <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
              <circle
                cx="17"
                cy="17"
                r="15.5"
                fill="var(--blanc)"
                stroke="var(--charbon)"
                stroke-width="1.5"
              />
              <circle cx="17" cy="17" :r="ESTIMATE_RADII[index]" fill="var(--nutrition-accent)" />
            </svg>
            {{ estimate.label }}
            <span class="small">≈ {{ formatKcal(estimate.kcal) }}</span>
          </button>
        </div>
      </section>
    </div>
    <div class="footer">
      <button
        type="submit"
        class="button primary main"
        :disabled="(isEmpty && !existingMeal) || isSaving"
      >
        {{ saveLabel }}
      </button>
    </div>
  </form>
</template>

<style scoped>
textarea {
  display: block;
  height: 72px;
  padding: 12px 16px;
  line-height: 1.4;
  resize: none;
}
.scan {
  display: flex;
  align-items: center;
  gap: 8px;
}
.line {
  min-height: 56px;
}
.keep {
  align-self: flex-start;
}
.dot {
  flex: none;
  width: 36px;
  height: 36px;
  border: var(--trait) solid var(--contour-fort);
  border-radius: 50%;
  display: grid;
  place-items: center;
}
.dot.chosen {
  border-color: var(--nutrition-accent);
  background: var(--nutrition-accent);
  color: var(--blanc);
}
.estimate {
  min-height: 92px;
  padding: 10px 4px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
}
.estimate .small {
  font-weight: 400;
}
.estimate[aria-pressed='true'] .small {
  color: var(--charbon);
}
</style>

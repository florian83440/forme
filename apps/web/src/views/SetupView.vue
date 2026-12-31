<script setup lang="ts">
import type { Profile } from '@forme/shared'
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import BigNumberField from '@/components/BigNumberField.vue'
import MealPlate from '@/components/MealPlate.vue'
import SportPicker from '@/components/SportPicker.vue'
import ThemePicker from '@/components/ThemePicker.vue'
import { canTakeAdvice, goalExplanation, goalWarning, takeAdvice } from '@/composables/useGoal'
import { currentWeight, needs, profile, recordWeight, updateProfile } from '@/composables/useProfile'
import {
  answered,
  isSetupComplete,
  markAnswered,
  pending,
  questions,
  weightGoal,
} from '@/composables/useSetup'
import { activeSports } from '@/composables/useSports'
import { accountName } from '@/data/account'
import { errorMessage } from '@/data/api'
import {
  formatDecimal,
  formatKcal,
  formatKg,
  parsePositive,
  plural,
  toFieldText,
} from '@/domain/format'
import { TARGET_LIMITS } from '@/domain/needs'
import {
  filledChapters,
  SETUP_CHAPTERS,
  type SetupQuestionId,
  type WeightGoal,
} from '@/domain/setup'
import { THEME_NAMES } from '@/domain/themes'
import ProfileField from '@/panels/ProfileField.vue'

const emit = defineEmits<{ close: [] }>()

const NUMBER_FIELDS = {
  weight: { label: 'Poids', unit: 'kg', min: 25, max: 400, step: 0.5, first: 70 },
  height: { label: 'Taille', unit: 'cm', min: 100, max: 250, step: 1, first: 170 },
  age: { label: 'Âge', unit: 'ans', min: 10, max: 120, step: 1, first: 30 },
} as const
const FIRST_GOAL_GAP_KG = 3
const SESSION_COUNTS = [1, 2, 3, 4, 5, 6, 7]
const DAY_COUNTS = [3, 4, 5, 6, 7]

const TITLES: Record<SetupQuestionId, string> = {
  theme: 'Quelle couleur te ressemble ?',
  sports: 'Tu bouges comment ?',
  sessions: 'Combien de séances par semaine ?',
  weight: 'Tu pèses combien aujourd’hui ?',
  goal: 'Et tu vises quoi ?',
  rate: 'À quel rythme ?',
  sex: 'Pour affiner le calcul, tu es…',
  height: 'Tu mesures combien ?',
  age: 'Tu as quel âge ?',
  days: 'Combien de jours veux-tu noter tes repas ?',
  weekend: 'Et le week-end ?',
  plan: 'Ton plan est prêt',
}
const HINTS: Partial<Record<SetupQuestionId, string>> = {
  theme: 'Elle habille toute l’app. Tu pourras la changer dans ton profil.',
  sports: 'Choisis un ou plusieurs sports. Le tien manque ? Crée-le.',
  sessions: 'Vise ce que tu tiens une semaine normale.',
  weight: 'C’est ton point de départ. Une estimation suffit.',
  sex: 'La formule de dépense au repos change un peu. Tu peux ne pas répondre.',
  days: 'Un défi atteignable vaut mieux qu’un sans-faute.',
  weekend: 'En mode léger, deux repas notés suffisent samedi et dimanche.',
  plan: 'Tu sais déjà combien tu vises ? Écris tes propres valeurs.',
}

const firstPending = isSetupComplete.value ? undefined : pending.value[0]?.id
const id = ref<SetupQuestionId>(firstPending ?? 'theme')
const index = computed(() => questions.value.findIndex((question) => question.id === id.value))
const question = computed(() => questions.value[index.value]!)
const plate = computed(() => filledChapters(questions.value, answered.value))

const title = useTemplateRef('title')
const kcalField = useTemplateRef('kcalField')
const proteinField = useTemplateRef('proteinField')
const typed = ref('')
const pickedGoal = ref<WeightGoal | null>(null)
const problem = ref('')
const reaction = ref('')
const isBusy = ref(false)
const isEditingSport = ref(false)

const numberField = computed(() =>
  id.value === 'weight' || id.value === 'height' || id.value === 'age'
    ? NUMBER_FIELDS[id.value]
    : null,
)
const goalField = computed(() => {
  const weight = currentWeight.value ?? NUMBER_FIELDS.weight.first
  const gap = pickedGoal.value === 'gain' ? FIRST_GOAL_GAP_KG : -FIRST_GOAL_GAP_KG
  return { ...NUMBER_FIELDS.weight, label: 'Poids visé', first: Math.round(weight + gap) }
})

/** Remet la réponse déjà connue dans le champ de la question affichée. */
function prepareQuestion() {
  problem.value = ''
  const known = {
    weight: currentWeight.value,
    goal: weightGoal.value === 'keep' ? null : profile.value.goalKg,
    height: profile.value.heightCm,
    age: profile.value.ageYears,
  }
  typed.value = id.value in known ? toFieldText(known[id.value as keyof typeof known]) : ''
  pickedGoal.value = weightGoal.value
}
watch(id, async () => {
  prepareQuestion()
  await nextTick()
  title.value?.focus()
})
prepareQuestion()
onMounted(() => title.value?.focus())
watch(typed, () => {
  problem.value = ''
})

interface Choice {
  label: string
  isChosen: boolean
  save: () => Promise<void>
}
const choose = (label: string, isChosen: boolean, changes: Partial<Profile>): Choice => ({
  label,
  isChosen,
  save: () => updateProfile(changes),
})
/** Une valeur par défaut n'est pas une réponse : rien n'est coché avant le premier choix. */
const isAnswered = (questionId: SetupQuestionId) => answered.value.includes(questionId)

const choices = computed<Choice[]>(() => {
  const { targetSessions, targetDays, ratePerWeekKg, sex, isWeekendLight } = profile.value
  const known = isAnswered(id.value)
  const sign = weightGoal.value === 'gain' ? '+' : '−'
  const rate = (label: string, kg: number) =>
    choose(`${label} : ${sign}${formatDecimal(kg, 2)} kg par semaine`, known && ratePerWeekKg === kg, {
      ratePerWeekKg: kg,
    })
  switch (id.value) {
    case 'sessions':
      return SESSION_COUNTS.map((count) =>
        choose(String(count), known && targetSessions === count, { targetSessions: count }),
      )
    case 'days':
      return DAY_COUNTS.map((count) =>
        choose(`${count} sur 7`, known && targetDays === count, { targetDays: count }),
      )
    case 'rate':
      return [rate('Tranquille', 0.25), rate('Régulier', 0.5), rate('Soutenu', 0.75)]
    case 'sex':
      return [
        choose('Un homme', sex === 'h', { sex: 'h' }),
        choose('Une femme', sex === 'f', { sex: 'f' }),
        choose('Je préfère ne pas répondre', known && sex === null, { sex: null }),
      ]
    case 'weekend':
      return [
        choose('Mode léger', known && isWeekendLight, { isWeekendLight: true }),
        choose('Comme en semaine', known && !isWeekendLight, { isWeekendLight: false }),
      ]
    default:
      return []
  }
})
const GOALS: { value: WeightGoal; label: string }[] = [
  { value: 'lose', label: 'Perdre du poids' },
  { value: 'keep', label: 'Rester stable' },
  { value: 'gain', label: 'Prendre du poids' },
]

function react(): string {
  const { targetSessions, targetDays, goalKg } = profile.value
  const count = activeSports.value.length
  switch (id.value) {
    case 'theme':
      return `${THEME_NAMES[profile.value.theme]}, c’est noté.`
    case 'sports':
      return count > 1 ? `${count} sports, beau mélange.` : `${activeSports.value[0]!.name}, c’est noté.`
    case 'sessions':
      return `${plural(targetSessions, 'séance')} par semaine : défi lancé.`
    case 'weight':
      return `Départ : ${formatKg(currentWeight.value!)}.`
    case 'goal':
      if (weightGoal.value === 'keep') return 'Stable, et en forme.'
      return `${formatKg(Math.abs(goalKg! - currentWeight.value!))} d’écart, une semaine après l’autre.`
    case 'rate':
      return 'Bon rythme. Tu pourras le changer.'
    case 'height':
      return 'Plus qu’une info sur toi.'
    case 'age':
      return 'Ton profil est complet. Reste ta semaine.'
    case 'days':
      return `${targetDays} jours sur 7, ça se tient.`
    case 'weekend':
      return 'Voilà ce que ça donne.'
    default:
      return ''
  }
}

const canContinue = computed(() => {
  if (id.value === 'sports') return activeSports.value.length > 0 && !isEditingSport.value
  if (id.value === 'goal') return pickedGoal.value === 'keep' || (pickedGoal.value !== null && typed.value !== '')
  if (numberField.value) return typed.value !== ''
  return id.value === 'theme' || id.value === 'plan' || choices.value.some(({ isChosen }) => isChosen)
})

function findProblem(value: number): string {
  const field = numberField.value ?? goalField.value
  if (value < field.min || value > field.max) {
    return `Écris un nombre entre ${field.min} et ${field.max} ${field.unit}.`
  }
  if (id.value !== 'goal') return ''
  const weight = currentWeight.value!
  if (pickedGoal.value === 'lose' && value >= weight) {
    return `Pour perdre du poids, vise moins de ${formatKg(weight)}.`
  }
  if (pickedGoal.value === 'gain' && value <= weight) {
    return `Pour prendre du poids, vise plus de ${formatKg(weight)}.`
  }
  return ''
}

async function saveTyped() {
  if (id.value === 'goal' && pickedGoal.value === 'keep') {
    await updateProfile({ goalKg: currentWeight.value })
    return
  }
  const value = parsePositive(typed.value)
  if (id.value === 'weight' && value !== currentWeight.value) await recordWeight(value)
  if (id.value === 'goal') await updateProfile({ goalKg: value })
  if (id.value === 'height') await updateProfile({ heightCm: value })
  if (id.value === 'age') await updateProfile({ ageYears: Math.round(value) })
}

async function answer(save?: () => Promise<void>) {
  if (isBusy.value) return
  if (kcalField.value?.hasProblem() || proteinField.value?.hasProblem()) return
  const isTyped = numberField.value || (id.value === 'goal' && pickedGoal.value !== 'keep')
  problem.value = isTyped ? findProblem(parsePositive(typed.value)) : ''
  if (problem.value) return
  isBusy.value = true
  try {
    await (save ?? (numberField.value || id.value === 'goal' ? saveTyped : undefined))?.()
    reaction.value = react()
    await markAnswered(id.value)
    const next = questions.value[index.value + 1]
    if (next) id.value = next.id
    else emit('close')
  } catch (error) {
    problem.value = errorMessage(error)
  } finally {
    isBusy.value = false
  }
}

function pickGoal(goal: WeightGoal) {
  // Le poids visé pour perdre ne convient pas pour prendre, et inversement.
  if (goal !== pickedGoal.value) typed.value = ''
  pickedGoal.value = goal
  problem.value = ''
}
function goBack() {
  reaction.value = ''
  id.value = questions.value[index.value - 1]!.id
}
</script>

<template>
  <main class="setup">
    <header class="on-brand">
      <MealPlate class="plate" :filled="plate" />
      <div class="line">
        <button v-if="index" type="button" class="back" aria-label="Question précédente" @click="goBack">
          <AppIcon name="back" :stroke="2.6" />
        </button>
        <p>{{ SETUP_CHAPTERS[question.chapter] }}, {{ index + 1 }} sur {{ questions.length }}</p>
      </div>
      <p class="reaction" role="status">
        {{ reaction || (index ? '' : `Salut ${accountName}, on règle Forme pour toi.`) }}
      </p>
      <h1 ref="title" class="page-title" tabindex="-1">{{ TITLES[id] }}</h1>
    </header>
    <form class="screen" novalidate @submit.prevent="answer()">
      <div class="scroll content">
        <p v-if="HINTS[id]" class="note">{{ HINTS[id] }}</p>
        <ThemePicker v-if="id === 'theme'" />
        <SportPicker v-else-if="id === 'sports'" v-model:is-editing="isEditingSport" />
        <BigNumberField v-else-if="numberField" v-model="typed" v-bind="numberField" :problem="problem" />
        <template v-else-if="id === 'goal'">
          <div class="stack" role="group" aria-label="Ton objectif">
            <button
              v-for="goal in GOALS"
              :key="goal.value"
              type="button"
              class="option big"
              :aria-pressed="pickedGoal === goal.value"
              @click="pickGoal(goal.value)"
            >
              {{ goal.label }}
            </button>
          </div>
          <section v-if="pickedGoal && pickedGoal !== 'keep'" class="stack">
            <h2 class="section-title">Quel poids vises-tu ?</h2>
            <BigNumberField v-model="typed" v-bind="goalField" :problem="problem" />
          </section>
        </template>
        <template v-else-if="id === 'plan'">
          <div class="columns two targets">
            <ProfileField
              ref="kcalField"
              label="Énergie par jour"
              unit="kcal"
              :value="profile.targetKcal"
              v-bind="TARGET_LIMITS.targetKcal"
              is-integer
              @save="updateProfile({ targetKcal: $event })"
            />
            <ProfileField
              ref="proteinField"
              label="Protéines par jour"
              unit="g"
              :value="profile.targetProtein"
              v-bind="TARGET_LIMITS.targetProtein"
              is-integer
              @save="updateProfile({ targetProtein: $event })"
            />
          </div>
          <p class="note">{{ goalExplanation }}</p>
          <p v-if="goalWarning" class="info" role="status">{{ goalWarning }}</p>
          <button v-if="canTakeAdvice && needs" type="button" class="button" @click="takeAdvice">
            Prendre les valeurs conseillées : {{ formatKcal(needs.advisedKcal) }} et
            {{ needs.advisedProtein }} g
          </button>
          <p class="small">Estimation à ajuster selon ta balance. Tout se change dans ton profil.</p>
        </template>
        <div
          v-else
          class="choices"
          :class="{ counts: id === 'sessions' || id === 'days' }"
          role="group"
          :aria-label="TITLES[id]"
        >
          <button
            v-for="choice in choices"
            :key="choice.label"
            type="button"
            class="option big"
            :aria-pressed="choice.isChosen"
            :disabled="isBusy"
            @click="answer(choice.save)"
          >
            {{ choice.label }}
          </button>
        </div>
        <p v-if="problem && !numberField && id !== 'goal'" class="error" role="alert">{{ problem }}</p>
      </div>
      <div class="footer">
        <button type="submit" class="button primary main" :disabled="!canContinue || isBusy">
          {{ id === 'plan' ? 'C’est parti' : 'Continuer' }}
        </button>
        <button v-if="id !== 'plan'" type="button" class="link-button later" @click="emit('close')">
          {{ isSetupComplete ? 'Fermer le questionnaire' : 'Finir plus tard' }}
        </button>
      </div>
    </form>
  </main>
</template>

<style scoped>
.setup {
  height: 100%;
  max-width: 480px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
}
header {
  position: relative;
  flex: none;
  min-height: 200px;
  overflow: hidden;
  padding: max(18px, env(safe-area-inset-top)) 118px 20px var(--marge);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.plate {
  position: absolute;
  right: 0;
  top: 50%;
  width: 96px;
  height: 192px;
  transform: translateY(-50%);
}
.line {
  min-height: 44px;
  display: flex;
  align-items: center;
  font-size: 14px;
  font-weight: 500;
}
.back {
  flex: none;
  width: 44px;
  height: 44px;
  margin-left: -12px;
  display: grid;
  place-items: center;
}
.reaction {
  min-height: 20px;
  margin-top: auto;
  font-size: 15px;
}
.page-title {
  font-size: 28px;
  line-height: 1.05;
}
.page-title:focus {
  outline: none;
}
.choices {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.choices.counts {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(92px, 1fr));
}
.big {
  min-height: 60px;
  padding: 8px 16px;
  font-size: 17px;
}
.later {
  width: 100%;
  margin-top: 4px;
}
.targets {
  gap: 12px;
}
</style>

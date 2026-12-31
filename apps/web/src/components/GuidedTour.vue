<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { isWide } from '@/composables/useLayout'
import { editorMode, isPlanning } from '@/composables/useMealEditor'
import { closeTour } from '@/composables/useTour'
import { placeBubble, TOUR_STEPS, type Box } from '@/domain/tour'

const SPOTLIGHT_MARGIN_PX = 8

const router = useRouter()
const startPath = router.currentRoute.value.fullPath
const dialog = useTemplateRef('dialog')
const bubble = useTemplateRef('bubble')
const nextButton = useTemplateRef('nextButton')

const index = ref(0)
const step = computed(() => TOUR_STEPS[index.value]!)
const isLast = computed(() => index.value === TOUR_STEPS.length - 1)
const spotlight = ref<Box | null>(null)
const position = ref({ left: 0, top: 0 })

let target: Element | null = null
const resizeObserver = new ResizeObserver(measure)

function measure() {
  if (!bubble.value) return
  const screen = { width: window.innerWidth, height: window.innerHeight }
  const box = target?.isConnected ? target.getBoundingClientRect() : null
  spotlight.value = box && {
    left: box.left - SPOTLIGHT_MARGIN_PX,
    top: box.top - SPOTLIGHT_MARGIN_PX,
    width: box.width + 2 * SPOTLIGHT_MARGIN_PX,
    height: box.height + 2 * SPOTLIGHT_MARGIN_PX,
  }
  const { offsetWidth: width, offsetHeight: height } = bubble.value
  position.value = placeBubble(box, { width, height }, screen)
}

/** Sur un petit écran, la bulle calée en bas peut recouvrir la fin de l'élément. */
function isTargetHidden(): boolean {
  if (!target || !bubble.value) return false
  const box = target.getBoundingClientRect()
  const { left, top } = position.value
  const { offsetWidth: width, offsetHeight: height } = bubble.value
  return (
    left < box.right && left + width > box.left && top < box.bottom && top + height > box.top
  )
}

async function showStep() {
  const shown = step.value
  // Le champ de saisie n'existe que dans l'onglet Repas. Un brouillon en cours est gardé.
  if (shown.target === 'food-text' && !isPlanning.value) editorMode.value = 'meal'
  // « replace » : la visite ne remplit pas l'historique du bouton Retour.
  await router.replace(shown.path)
  await nextTick()
  if (shown !== step.value || !bubble.value) return
  target = shown.target ? document.querySelector(`[data-tour="${shown.target}"]`) : null
  target?.scrollIntoView({ block: 'nearest' })
  resizeObserver.disconnect()
  resizeObserver.observe(bubble.value)
  if (target) resizeObserver.observe(target)
  measure()
  if (isTargetHidden()) {
    target?.scrollIntoView({ block: 'start' })
    measure()
  }
}

function goBack() {
  index.value--
  // Le bouton « Précédent » disparaît à la première étape : le focus ne doit pas se perdre.
  if (!index.value) nextButton.value?.focus()
}
const goNext = () => (isLast.value ? closeTour() : index.value++)

async function skip() {
  await router.replace(startPath)
  await closeTour()
}

watch([index, isWide], showStep, { flush: 'post' })
onMounted(() => {
  dialog.value?.showModal()
  window.addEventListener('resize', measure)
  void showStep()
})
onBeforeUnmount(() => {
  resizeObserver.disconnect()
  window.removeEventListener('resize', measure)
})
</script>

<template>
  <dialog ref="dialog" aria-label="Visite guidée" @cancel.prevent="skip">
    <div
      class="spotlight"
      :class="{ visible: spotlight }"
      :style="
        spotlight && {
          left: `${spotlight.left}px`,
          top: `${spotlight.top}px`,
          width: `${spotlight.width}px`,
          height: `${spotlight.height}px`,
        }
      "
    />
    <section
      ref="bubble"
      class="bubble"
      :style="{ left: `${position.left}px`, top: `${position.top}px` }"
    >
      <div class="between heading">
        <p class="small">Étape {{ index + 1 }} sur {{ TOUR_STEPS.length }}</p>
        <button v-if="!isLast" type="button" class="link-button" @click="skip">
          Passer la visite
        </button>
      </div>
      <div class="stack" aria-live="polite">
        <h2 class="section-title">{{ step.title }}</h2>
        <p class="note">{{ step.text }}</p>
      </div>
      <div class="actions">
        <button v-if="index" type="button" class="button" @click="goBack">Précédent</button>
        <button ref="nextButton" type="button" class="button primary" autofocus @click="goNext">
          {{ isLast ? 'Terminer la visite' : index ? 'Suivant' : 'Commencer la visite' }}
        </button>
      </div>
    </section>
  </dialog>
</template>

<style scoped>
dialog {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  padding: 0;
  border: 0;
  overflow: hidden;
  background: none;
  color: inherit;
}
dialog::backdrop {
  background: none;
}
/* L'ombre pleine sert de voile autour de l'élément : elle laisse un trou à sa place. */
.spotlight {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 0;
  height: 0;
  border-radius: var(--rayon-carte);
  box-shadow: 0 0 0 200vmax var(--voile);
}
.spotlight.visible {
  outline: 3px solid var(--blanc);
}
.bubble {
  position: absolute;
  width: min(360px, 100% - 32px);
  max-height: calc(100% - 32px);
  overflow-y: auto;
  padding: 8px 16px 16px;
  border-radius: var(--rayon-carte);
  background: var(--blanc);
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.heading {
  min-height: 44px;
}
.actions {
  display: flex;
  gap: 8px;
}
.actions .primary {
  flex: 1 1 0;
}
</style>

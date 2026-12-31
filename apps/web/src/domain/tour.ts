export interface TourStep {
  title: string
  text: string
  path: string
  /** Valeur de l'attribut data-tour de l'élément éclairé, null pour un message seul. */
  target: string | null
}

export const TOUR_STEPS: readonly TourStep[] = [
  {
    title: 'Bienvenue dans Forme',
    text: 'On fait le tour ensemble, en une minute. Tu peux passer la visite et la revoir plus tard.',
    path: '/',
    target: null,
  },
  {
    title: 'Tes repas du jour',
    text: 'Touche le bouton d’un repas pour le noter. S’il a un habituel ou un repas prévu, un geste suffit. L’assiette se remplit à chaque repas.',
    path: '/',
    target: 'meals',
  },
  {
    title: 'Écris ce que tu manges',
    text: 'Par exemple « 80 g pâtes, 150 g poulet ». Forme calcule les calories et les protéines. Tu peux aussi scanner un code-barres.',
    path: '/noter',
    target: 'food-text',
  },
  {
    title: 'Prévois, ou note un écart',
    text: '« Planifier » prépare tes repas sur 7 jours. « Écart » te montre son effet sur ta semaine.',
    path: '/noter',
    target: 'entry-modes',
  },
  {
    title: 'Ta semaine de sport',
    text: 'Ajoute tes séances, faites ou à venir, dans les sports que tu as choisis.',
    path: '/sport',
    target: 'add-session',
  },
  {
    title: 'Ta condition et ta fatigue',
    text: 'Elles se calculent à partir de tes séances. Tu verras aussi la fatigue de chaque muscle.',
    path: '/sport/charge',
    target: 'fitness',
  },
  {
    title: 'Ton bilan',
    text: 'Tes jours notés et tes séances face à tes objectifs. Plus bas : ton calendrier, tes résultats et ton poids.',
    path: '/bilan',
    target: 'goals',
  },
  {
    title: 'Tes réglages',
    text: 'Ton poids, tes sports et tes objectifs se changent ici, dans Mon compte. Pour revoir la visite, le bouton est plus bas sur cette page.',
    path: '/profil',
    target: 'profile-fields',
  },
]

export interface Size {
  width: number
  height: number
}
export interface Box extends Size {
  left: number
  top: number
}

const SCREEN_EDGE_PX = 16
const TARGET_GAP_PX = 20

const clamp = (value: number, max: number) =>
  Math.max(SCREEN_EDGE_PX, Math.min(value, max - SCREEN_EDGE_PX))

/** Place la bulle à côté de l'élément éclairé, sans le cacher si l'écran le permet. */
export function placeBubble(
  target: Box | null,
  bubble: Size,
  screen: Size,
): { left: number; top: number } {
  if (!target) {
    return {
      left: (screen.width - bubble.width) / 2,
      top: (screen.height - bubble.height) / 2,
    }
  }
  const alignedLeft = clamp(target.left, screen.width - bubble.width)
  const alignedTop = clamp(target.top, screen.height - bubble.height)
  const lowestTop = screen.height - bubble.height - SCREEN_EDGE_PX

  const below = target.top + target.height + TARGET_GAP_PX
  if (below <= lowestTop) return { left: alignedLeft, top: below }
  const above = target.top - TARGET_GAP_PX - bubble.height
  if (above >= SCREEN_EDGE_PX) return { left: alignedLeft, top: above }
  const before = target.left - TARGET_GAP_PX - bubble.width
  if (before >= SCREEN_EDGE_PX) return { left: before, top: alignedTop }
  const after = target.left + target.width + TARGET_GAP_PX
  if (after + bubble.width + SCREEN_EDGE_PX <= screen.width) return { left: after, top: alignedTop }
  return { left: alignedLeft, top: lowestTop }
}

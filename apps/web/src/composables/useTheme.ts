import type { ThemeId } from '@forme/shared'
import { watch } from 'vue'
import { accountState } from '@/data/account'
import { isThemeId } from '@/domain/themes'
import { profile } from './useProfile'

/** Copie locale, pour afficher la bonne couleur avant la lecture du profil. */
const STORAGE_KEY = 'forme-theme'

function showTheme(theme: ThemeId): void {
  const root = document.documentElement
  root.dataset.theme = theme
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', getComputedStyle(root).getPropertyValue('--marque').trim())
}

export function startTheme(): void {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (isThemeId(saved)) showTheme(saved)
  watch([accountState, () => profile.value.theme], ([state, theme]) => {
    // Pendant le chargement, le profil n'est pas encore lu : on garde la couleur en place.
    if (state !== 'signed-in' && state !== 'signed-out') return
    showTheme(theme)
    localStorage.setItem(STORAGE_KEY, theme)
  })
}

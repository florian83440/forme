import { THEME_IDS, type ThemeId } from '@forme/shared'

export const THEME_NAMES: Record<ThemeId, string> = {
  orange: 'Orange',
  blue: 'Bleu',
  green: 'Vert',
  violet: 'Violet',
  pink: 'Rose',
}

export const isThemeId = (value: unknown): value is ThemeId =>
  THEME_IDS.some((id) => id === value)

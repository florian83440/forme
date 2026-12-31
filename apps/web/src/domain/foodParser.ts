import foodsJson from '@root/donnees/aliments.json'
import { normalizeText } from './format'

interface Food {
  nom: string
  mots: string[]
  kcal100g: number
  proteines100g: number
  portionG: number
  compteALaPiece: boolean
  kcal100gCuit?: number
  proteines100gCuit?: number
  source: string
}

export interface FoodLine {
  raw: string
  /** null : aliment non reconnu, donc non compté. */
  name: string | null
  grams: number
  /** Nombre de pièces, si l'aliment a été compté à la pièce. */
  pieces: number | null
  isPortionGuessed: boolean
  canBeCooked: boolean
  isCooked: boolean
  isFromCiqual: boolean
  kcal: number
  protein: number
}

const MAX_PIECES = 12
const GRAMS_PER_UNIT: Record<string, number> = { kg: 1000, l: 1000, cl: 10 }
const SEPARATORS = /[,;+\n]|\s(?:et|avec)\s/i
const QUANTITY = /(\d+(?:\.\d+)?)\s*(kg|grammes?|gr?|cl|ml|l)?(?![a-z0-9])/

const foods = foodsJson as Food[]

// Le mot le plus long gagne : « pain complet » passe avant « pain ».
const keywords = foods
  .flatMap((food) =>
    food.mots.map((keyword) => ({
      length: keyword.length,
      food,
      pattern: new RegExp(
        `\\b${keyword
          .split(' ')
          .map((word) => `${word}[sx]?`)
          .join(' ')}\\b`,
      ),
    })),
  )
  .sort((a, b) => b.length - a.length)

/** « 80g pates, 150 poulet » devient une liste de lignes chiffrées. */
export function parseMealText(
  text: string,
  cookedChoices: Record<string, boolean> = {},
): FoodLine[] {
  return text
    .replace(/(\d),(\d)/g, '$1.$2')
    .split(SEPARATORS)
    .map((raw) => raw.trim())
    .filter(Boolean)
    .map((raw) => parseLine(raw, cookedChoices))
}

function parseLine(raw: string, cookedChoices: Record<string, boolean>): FoodLine {
  const normalized = normalizeText(raw)
  const food = keywords.find(({ pattern }) => pattern.test(normalized))?.food
  if (!food) {
    return {
      raw,
      name: null,
      grams: 0,
      pieces: null,
      isPortionGuessed: false,
      canBeCooked: false,
      isCooked: false,
      isFromCiqual: false,
      kcal: 0,
      protein: 0,
    }
  }

  const match = normalized.match(QUANTITY)
  const quantity = match ? Number(match[1]) : null
  const unit = match?.[2]
  const isCounted =
    quantity !== null && !unit && quantity <= MAX_PIECES && food.compteALaPiece
  const grams =
    quantity === null
      ? food.portionG
      : quantity * (isCounted ? food.portionG : (GRAMS_PER_UNIT[unit ?? ''] ?? 1))

  const canBeCooked = food.kcal100gCuit !== undefined
  const isCooked =
    canBeCooked && (cookedChoices[food.nom] ?? /\bcuite?s?\b/.test(normalized))
  const kcal100g = isCooked ? food.kcal100gCuit! : food.kcal100g
  const protein100g = isCooked ? food.proteines100gCuit! : food.proteines100g

  return {
    raw,
    name: food.nom,
    grams: Math.round(grams),
    pieces: isCounted ? quantity : null,
    isPortionGuessed: quantity === null,
    canBeCooked,
    isCooked,
    isFromCiqual: food.source.startsWith('Ciqual'),
    kcal: Math.round((grams * kcal100g) / 100),
    protein: Math.round((grams * protein100g) / 100),
  }
}

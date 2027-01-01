import { z } from 'zod'

/** Schémas des données de Forme, validés par le navigateur et par l'API. */

export const SLOT_COUNT = 4
export const SPORT_COLORS = ['orange', 'violet', 'blue', 'green'] as const
export const THEME_IDS = ['orange', 'blue', 'green', 'violet', 'pink'] as const
export const MAX_SPORT_NAME_LENGTH = 30
export const MAX_TEMPLATE_NAME_LENGTH = 40
export const MAX_SETS = 50
export const MAX_REPS = 3600
export const MAX_LOAD_KG = 1000
export const ZONE_IDS = ['sho', 'thi', 'pec', 'glu', 'bac', 'cal', 'arm', 'abs'] as const
export const MAX_CHANGES_PER_SYNC = 500
export const MIN_PASSWORD_LENGTH = 12

const isoDate = z.iso.date()
const name = z.string().trim().min(1).max(200)
const kcal = z.number().min(0).max(20_000)
const protein = z.number().min(0).max(2_000)
const slot = z.number().int().min(0).max(SLOT_COUNT - 1)
const zoneId = z.enum(ZONE_IDS)
const sportId = z.string().min(1).max(64)
const weightKg = z.number().min(25).max(400)

const profileSchema = z.object({
  goalKg: weightKg.nullable(),
  heightCm: z.number().min(100).max(250).nullable(),
  ageYears: z.number().int().min(10).max(120).nullable(),
  sex: z.enum(['h', 'f']).nullable(),
  ratePerWeekKg: z.number().min(0.1).max(1),
  targetKcal: z.number().min(1200).max(5000).nullable(),
  targetProtein: z.number().min(40).max(300).nullable(),
  targetDays: z.number().int().min(1).max(7),
  targetSessions: z.number().int().min(1).max(14),
  isWeekendLight: z.boolean(),
  /** Absent des profils créés avant les thèmes. */
  theme: z.enum(THEME_IDS).default('orange'),
})

const weighInSchema = z.object({ date: isoDate, kg: weightKg })

const mealItemSchema = z.object({ usualId: z.string().max(64), name, kcal, protein })

const mealSchema = z.object({
  date: isoDate,
  slot,
  items: z.array(mealItemSchema).max(30),
  text: z.string().max(1000),
  /** Choix « cuit » (true) ou « cru » (false), par nom d'aliment. */
  cookedChoices: z.record(z.string().max(100), z.boolean()),
  estimate: z.number().int().min(0).max(2).nullable(),
  /** Total figé à la saisie : il ne bouge plus si un habituel ou une valeur change. */
  kcal,
  protein,
})

const usualSchema = z.object({ slot, name, kcal, protein, createdAt: z.number() })

const slipSchema = z.object({
  date: isoDate,
  type: name,
  amount: name,
  kcal,
  createdAt: z.number(),
})

const reps = z.number().int().min(1).max(MAX_REPS)
const loadKg = z.number().min(0).max(MAX_LOAD_KG)
/** Zone choisie pour un exercice créé à la main, null pour ceux de la bibliothèque. */
const exerciseKey = { name, zone: zoneId.nullable() }

const exerciseSetSchema = z.object({ reps, loadKg, isDone: z.boolean() })
const currentExerciseSchema = z.object({
  ...exerciseKey,
  sets: z.array(exerciseSetSchema).max(MAX_SETS),
})
/** Avant janvier 2027, les répétitions et la charge étaient communes à toutes les séries. */
const uniformExerciseSchema = z
  .object({ ...exerciseKey, reps, loadKg, sets: z.array(z.boolean()).max(MAX_SETS) })
  .transform(({ name, zone, reps, loadKg, sets }) => ({
    name,
    zone,
    sets: sets.map((isDone) => ({ reps, loadKg, isDone })),
  }))
const exerciseSchema = z.union([currentExerciseSchema, uniformExerciseSchema])

const exercisesSchema = z.array(exerciseSchema).max(60)

const sessionSchema = z.object({
  date: isoDate,
  /** Sport du catalogue (« run ») ou créé par la personne (uuid). */
  sport: sportId,
  minutes: z.number().int().min(1).max(1440),
  effort: z.number().min(1).max(10),
  km: z.number().min(0).max(1000),
  isDone: z.boolean(),
  exercises: exercisesSchema,
  /** Heure de la première série cochée, pour mesurer la durée réelle. */
  startedAt: z.number().nullable(),
  createdAt: z.number(),
})

/** Une séance de salle préparée à l'avance. Ses séries restent toutes à faire. */
const sessionTemplateSchema = z.object({
  name: z.string().trim().min(1).max(MAX_TEMPLATE_NAME_LENGTH),
  exercises: exercisesSchema,
  createdAt: z.number(),
})

/** Un sport de la personne. Son id est celui du catalogue, ou un uuid s'il est créé. */
const sportSchema = z.object({
  name: z.string().trim().min(1).max(MAX_SPORT_NAME_LENGTH),
  hasDistance: z.boolean(),
  color: z.enum(SPORT_COLORS),
  /** Zones travaillées. null : la répartition du catalogue, ou tout le corps. */
  zones: z.array(zoneId).min(1).max(ZONE_IDS.length).nullable(),
  /** Retiré de la liste, mais gardé pour nommer les séances passées. */
  isArchived: z.boolean(),
  createdAt: z.number(),
})

/** Avancement du questionnaire de démarrage. */
const setupSchema = z.object({
  answered: z.array(z.string().max(30)).max(50),
  isComplete: z.boolean(),
})

const productSchema = z.object({
  barcode: z.string().regex(/^\d{8,14}$/),
  name,
  kcal100g: kcal,
  protein100g: protein,
  portionG: z.number().min(0).max(10_000),
})

/** Présent dès que la visite guidée a été vue ou passée. */
const tourSchema = z.object({ seenAt: z.number().int().positive() })

export const recordSchemas = {
  profile: profileSchema,
  weighIn: weighInSchema,
  meal: mealSchema,
  plannedMeal: mealSchema,
  usual: usualSchema,
  slip: slipSchema,
  session: sessionSchema,
  sessionTemplate: sessionTemplateSchema,
  product: productSchema,
  tour: tourSchema,
  sport: sportSchema,
  setup: setupSchema,
} as const

export type RecordType = keyof typeof recordSchemas
export type RecordDataMap = { [T in RecordType]: z.infer<(typeof recordSchemas)[T]> }

export type Profile = RecordDataMap['profile']
export type ThemeId = Profile['theme']
export type WeighIn = RecordDataMap['weighIn']
export type Meal = RecordDataMap['meal']
export type MealItem = z.infer<typeof mealItemSchema>
export type Usual = RecordDataMap['usual']
export type Slip = RecordDataMap['slip']
export type Exercise = z.infer<typeof exerciseSchema>
export type ExerciseSet = z.infer<typeof exerciseSetSchema>
export type Session = RecordDataMap['session']
export type SessionTemplate = RecordDataMap['sessionTemplate']
export type Product = RecordDataMap['product']
export type SavedSport = RecordDataMap['sport']
export type SportColor = (typeof SPORT_COLORS)[number]
export type ZoneId = (typeof ZONE_IDS)[number]

export const RECORD_TYPES = Object.keys(recordSchemas) as RecordType[]

const recordTypeSchema = z.enum(RECORD_TYPES as [RecordType, ...RecordType[]])
const recordKey = {
  type: recordTypeSchema,
  id: z.string().min(1).max(64),
  updatedAt: z.number().int().positive(),
}

/** Un changement : la donnée complète, ou null si elle est supprimée. */
export const changeSchema = z
  .object({ ...recordKey, data: z.unknown() })
  .transform((change, context) => {
    if (change.data === null) return { ...change, data: null }
    const parsed = recordSchemas[change.type].safeParse(change.data)
    if (!parsed.success) {
      context.addIssue({ code: 'custom', message: `Donnée invalide : ${change.type}` })
      return z.NEVER
    }
    return { ...change, data: parsed.data }
  })

export type Change = z.infer<typeof changeSchema>

export const syncRequestSchema = z.object({
  /** Compte ouvert sur l'appareil : le serveur refuse s'il diffère de celui du cookie. */
  accountId: z.uuid(),
  cursor: z.number().int().min(0),
  changes: z.array(changeSchema).max(MAX_CHANGES_PER_SYNC),
})

export interface SyncResponse {
  cursor: number
  hasMore: boolean
  changes: Change[]
}

export const EXPORT_FORMAT = 'forme-export'

export const exportSchema = z.object({
  format: z.literal(EXPORT_FORMAT),
  version: z.literal(1),
  exportedAt: z.string(),
  records: z.array(changeSchema).max(200_000),
})

const password = z.string().min(MIN_PASSWORD_LENGTH).max(200)
const email = z.string().trim().toLowerCase().max(254).pipe(z.email())
export const signUpRequestSchema = z.object({
  email,
  name: z.string().trim().min(1).max(50),
  password,
})
export const loginRequestSchema = z.object({ email, password: z.string().min(1).max(200) })
export const accountDeletionSchema = z.object({ password: z.string().min(1).max(200) })
export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: password,
})

export interface Account {
  id: string
  name: string
  /** null : compte créé avant les e-mails, complété à sa prochaine connexion. */
  email: string | null
}

export interface AccountStatus {
  account: Account | null
}

export interface ProductLookup {
  barcode: string
  name: string
  /** null : valeur absente de la base, à lire sur l'étiquette. Jamais zéro par défaut. */
  kcal100g: number | null
  protein100g: number | null
  portionG: number | null
}

import {
  recordSchemas,
  type Exercise,
  type Meal,
  type Profile,
  type SavedSport,
  type Session,
  type ZoneId,
} from '@forme/shared'
import tokensCss from '@root/docs/charte/tokens.css?raw'
import tokens from '@root/docs/charte/tokens.json'
import examples from '@root/donnees/exemples-de-calcul.json'
import { describe, expect, it } from 'vitest'
import { addDays, daysBetween, startOfWeek, weekdayIndex } from '@/domain/dates'
import {
  addSet,
  changeSet,
  completeExercises,
  customExercises,
  liftedKg,
  loadRange,
  matchesExercise,
  measureMinutes,
  repsRange,
  startExercise,
  stepSets,
  withAllSets,
} from '@/domain/exercises'
import { parseMealText } from '@/domain/foodParser'
import { formatDecimal, formatDuration, formatNumber, parsePositive } from '@/domain/format'
import { fitnessBetween, fitnessCurve, formLevel } from '@/domain/load'
import { computeNeeds, forecastGoal, isBelowResting, isGoalVeryLow } from '@/domain/needs'
import {
  describeMeal,
  draftTotals,
  emptyDraft,
  favoriteUsual,
  requiredMeals,
  slipKcal,
} from '@/domain/nutrition'
import { exerciseProgress, fiveKmChange, mainLiftChange, weightTrend } from '@/domain/progress'
import {
  askedQuestions,
  filledChapters,
  pendingQuestions,
  weightGoalOf,
} from '@/domain/setup'
import { SPORT_PRESETS } from '@/domain/sportPresets'
import { buildSports, describePace, parseSessionText, pickColor } from '@/domain/sports'
import { isThemeId } from '@/domain/themes'
import { placeBubble, TOUR_STEPS } from '@/domain/tour'
import { computeZones, FATIGUE_LEVELS, recoveryDays, zoneShares } from '@/domain/zones'

const SPORT_BY_INDEX = ['gym', 'combat', 'run', 'ride']
const SPORTS = buildSports([], new Set(SPORT_BY_INDEX))
const MONDAY = '2026-12-28'
const WEDNESDAY = '2026-12-30'

const session = (values: Partial<Session>): Session => ({
  date: MONDAY,
  sport: 'gym',
  minutes: 60,
  effort: 6,
  km: 0,
  isDone: true,
  exercises: [],
  startedAt: null,
  createdAt: 0,
  ...values,
})
interface ExerciseValues {
  name?: string
  zone?: ZoneId | null
  reps?: number
  loadKg?: number
  /** Une entrée par série : faite ou non. */
  sets?: boolean[]
}
const exercise = ({
  name = 'Développé couché',
  zone = null,
  reps = 8,
  loadKg = 60,
  sets = [true, true, true],
}: ExerciseValues): Exercise => ({
  name,
  zone,
  sets: sets.map((isDone) => ({ reps, loadKg, isDone })),
})
const profile: Profile = {
  goalKg: 74,
  heightCm: 178,
  ageYears: 32,
  sex: null,
  ratePerWeekKg: 0.5,
  targetKcal: 2300,
  targetProtein: 160,
  targetDays: 5,
  targetSessions: 7,
  isWeekendLight: false,
  theme: 'orange',
}

describe('texte vers calories', () => {
  for (const [text, expected] of Object.entries(examples.repasEnTexte)) {
    it(text, () => {
      const lines = parseMealText(text).map((line) => ({
        nom: line.name,
        grammes: line.name ? line.grams : null,
        kcal: line.kcal,
        proteines: line.protein,
        cuit: line.isCooked,
        portionSupposee: line.isPortionGuessed,
      }))
      expect(lines).toEqual(expected)
    })
  }

  it('donne 456 kcal et 45 g de protéines pour l’exemple de référence', () => {
    const draft = { ...emptyDraft(), text: '80g pates, 150 poulet' }
    expect(draftTotals(1, draft)).toEqual({ kcal: 456, protein: 45 })
    expect(describeMeal(1, draft)).toBe('Pâtes 80 g, poulet 150 g')
  })

  it('le bouton cru ou cuit passe avant le texte', () => {
    expect(parseMealText('100 g riz cuit', { Riz: false })[0]).toMatchObject({
      isCooked: false,
      kcal: 350,
    })
  })

  it('accepte un texte vide ou fait de séparateurs', () => {
    expect(parseMealText('')).toEqual([])
    expect(parseMealText(' , ;\n+ ')).toEqual([])
  })
})

describe('repas', () => {
  it('une estimation remplace le reste', () => {
    expect(draftTotals(0, { ...emptyDraft(), estimate: 1 })).toEqual({ kcal: 500, protein: 20 })
  })

  it('le mode léger demande deux repas le week-end seulement', () => {
    expect(requiredMeals('2027-01-02', true)).toBe(2)
    expect(requiredMeals('2027-01-02', false)).toBe(3)
    expect(requiredMeals(WEDNESDAY, true)).toBe(3)
  })

  it('propose l’habituel le plus noté', () => {
    const usual = (id: string, createdAt: number) => ({
      id, slot: 0, name: id, kcal: 100, protein: 1, createdAt,
    })
    const meal = (date: string, usualId: string): Meal => ({
      ...emptyDraft(), date, slot: 0, kcal: 100, protein: 1,
      items: [{ usualId, name: usualId, kcal: 100, protein: 1 }],
    })
    const usuals = [usual('a', 1), usual('b', 2)]
    expect(favoriteUsual(usuals, [])?.id).toBe('a')
    expect(favoriteUsual(usuals, [meal('2026-01-01', 'b')])?.id).toBe('b')
    expect(favoriteUsual([], [])).toBeNull()
  })

  it('arrondit un écart à la dizaine', () => {
    expect(slipKcal(590, 0.6)).toBe(350)
  })
})

describe('séances en texte', () => {
  for (const [text, { k, km, min, rpe }] of Object.entries<{
    k: number
    km?: string
    min: string
    rpe?: number
  }>(examples.seancesEnTexte)) {
    it(text, () => {
      expect(parseSessionText(text, SPORTS)).toEqual({
        sport: SPORT_BY_INDEX[k],
        minutes: min,
        ...(km && { km }),
        ...(rpe && { effort: rpe }),
      })
    })
  }

  it('calcule l’allure ou la vitesse', () => {
    expect(describePace('run', 32, 6)).toBe('5 min 20 au km')
    expect(describePace('ride', 45, 18)).toBe('24 km/h de moyenne')
    expect(describePace('run', 32, 0)).toBe('')
  })
})

describe('besoins', () => {
  const expected = examples.profilExemple.besoins
  const needs = computeNeeds(profile, expected.w)!

  it('reprend les valeurs du profil d’exemple', () => {
    expect(needs.resting).toBeCloseTo(expected.base)
    expect(needs.total).toBeCloseTo(expected.burn)
    expect(needs.direction).toBe(expected.way)
    expect(needs.advisedProtein).toBe(expected.prot)
    expect(needs.weeklyDeficit).toBe(expected.deficit)
  })

  it('annonce la date du poids visé', () => {
    const forecast = forecastGoal(needs, 78, 74)!
    expect(formatDecimal(forecast.pacePerWeekKg)).toBe('0,2')
    expect(addDays(WEDNESDAY, forecast.weeks * 7)).toBe('2027-04-28')
  })

  it('plafonne l’activité : 6 séances ne conseillent pas plus que 5', () => {
    const adviceFor = (targetSessions: number) =>
      computeNeeds({ ...profile, targetSessions }, 78)!.advisedKcal
    expect(adviceFor(2)).toBeLessThan(adviceFor(3))
    expect(adviceFor(6)).toBe(adviceFor(5))
    expect(adviceFor(14)).toBe(adviceFor(5))
  })

  it('n’annonce rien si les calories ne mènent pas à l’objectif', () => {
    const tooMuch = computeNeeds({ ...profile, targetKcal: 4000 }, 78)!
    expect(forecastGoal(tooMuch, 78, 74)).toBeNull()
  })

  it('ne conseille jamais moins que la dépense au repos', () => {
    const fast = { ...profile, targetSessions: 1, ratePerWeekKg: 1 }
    const result = computeNeeds(fast, 78)!
    expect(result.advisedKcal).toBeGreaterThanOrEqual(Math.floor(result.resting / 50) * 50)
  })

  it('attend un profil complet', () => {
    expect(computeNeeds(profile, null)).toBeNull()
    expect(computeNeeds({ ...profile, ageYears: null }, 78)).toBeNull()
  })

  it('signale un objectif trop bas', () => {
    expect(isGoalVeryLow(55, 178)).toBe(true)
    expect(isGoalVeryLow(74, 178)).toBe(false)
    expect(isBelowResting(1500, needs)).toBe(true)
    expect(isBelowResting(2300, needs)).toBe(false)
  })
})

describe('charge et fatigue', () => {
  const week = [
    session({ date: MONDAY, sport: 'gym', minutes: 62, effort: 7 }),
    session({ date: '2026-12-29', sport: 'combat', minutes: 90, effort: 8 }),
  ]

  it('donne la fatigue par zone de la maquette', () => {
    const zones = computeZones(week, WEDNESDAY, SPORTS)
    expect(zones.map(({ name, level }) => ({ zone: name, niveau: FATIGUE_LEVELS[level] }))).toEqual(
      examples.fatigueParZoneMercredi,
    )
    const shoulders = zones.find(({ id }) => id === 'sho')!
    expect(shoulders.loadBySport.map(({ load }) => load)).toEqual([87, 108])
    expect(recoveryDays(shoulders.fatigue)).toBe(2)
  })

  it('compte les séances de la semaine passée, pas celles à venir', () => {
    const zones = computeZones(week, addDays(MONDAY, 7), SPORTS)
    expect(zones.some(({ fatigue }) => fatigue > 5)).toBe(true)
    expect(computeZones(week, addDays(MONDAY, -1), SPORTS).every(({ fatigue }) => !fatigue)).toBe(true)
  })

  it('répartit une séance détaillée selon les séries faites', () => {
    const shares = zoneShares(
      session({
        exercises: [
          exercise({ sets: [true, true, false] }),
          exercise({ name: 'Mollets debout', sets: [true, true] }),
          exercise({ name: 'Squat', sets: [false] }),
        ],
      }),
      SPORTS,
    )
    expect(shares.cal).toBeCloseTo(0.5)
    expect(shares.pec).toBeCloseTo(0.3)
    expect(shares.thi).toBe(0)
  })

  it('reprend la courbe de la maquette', () => {
    const base = [434, 720, 385, 720, 420, 196, 225]
    const weeks: [string, number][] = [
      ['1111011', 2850], ['1111011', 2700], ['1101011', 2550], ['1111011', 2980], ['1111111', 3050],
    ]
    const daily = weeks.flatMap(([days, total]) => {
      const loads = base.map((load, index) => (days[index] === '1' ? load : 0))
      const sum = loads.reduce((a, b) => a + b, 0)
      return loads.map((load) => (load / sum) * total)
    })
    const last = fitnessCurve([...daily, 434, 720], 340).at(-1)!
    expect([Math.round(last.fitness), Math.round(last.fatigue)]).toEqual([384, 439])
    expect(formLevel(last)).toBe(2)
  })

  it('n’annonce pas une fatigue haute dès les premiers jours', () => {
    const regular = [0, 2, 4].map((day) => session({ date: addDays(MONDAY, day) }))
    const curve = fitnessBetween(regular, MONDAY, addDays(MONDAY, 6), addDays(MONDAY, 6))
    expect(curve).toHaveLength(7)
    expect(Math.max(...curve.map(formLevel))).toBeLessThan(3)
  })

  it('reste à zéro sans séance', () => {
    const curve = fitnessBetween([], MONDAY, addDays(MONDAY, 6), MONDAY)
    expect(curve).toHaveLength(7)
    expect(curve.every(({ fitness }) => fitness === 0)).toBe(true)
    expect(formLevel(curve[0]!)).toBe(0)
  })
})

describe('exercices et progressions', () => {
  it('mesure la durée réelle, ou compte 4 min par série', () => {
    const work = [exercise({})]
    const now = Date.UTC(2026, 0, 5, 12)
    expect(measureMinutes(work, now - 55 * 60_000, now)).toBe(55)
    expect(measureMinutes(work, now - 60_000, now)).toBe(12)
    expect(measureMinutes(work, now - 10 * 3_600_000, now)).toBe(12)
    expect(measureMinutes(work, null, now)).toBe(12)
  })

  it('reprend le dernier poids utilisé', () => {
    const first = { loadKg: 60, reps: 8, isDone: false }
    expect(startExercise('Squat', null, null).sets).toEqual([first, first, first])
    expect(
      startExercise('Squat', null, exercise({ name: 'Squat', loadKg: 82.5, sets: [true] })).sets,
    ).toEqual([{ loadKg: 82.5, reps: 8, isDone: false }])
  })

  it('cherche par nom ou par muscle', () => {
    expect(matchesExercise('Squat', { thi: 3 }, 'cuisse')).toBe(true)
    expect(matchesExercise('Curl marteau', { arm: 3 }, 'biceps')).toBe(true)
    expect(matchesExercise('Tractions', { bac: 3, arm: 2 }, 'biceps')).toBe(false)
  })

  const history = [55, 57.5, 60].map((loadKg, index) =>
    session({ date: addDays(MONDAY, index * 7), exercises: [exercise({ loadKg })] }),
  )

  it('repère un record', () => {
    const [progress] = exerciseProgress(history, 'load')
    expect(progress).toMatchObject({ name: 'Développé couché', gain: 5, isRecord: true })
    expect(exerciseProgress(history, 'sets')[0]).toMatchObject({ gain: 0, isRecord: false })
    expect(mainLiftChange(history)).toEqual({ name: 'Développé couché', gainKg: 5 })
  })

  it('compare les courses sur 5 km', () => {
    const run = (date: string, minutes: number) => session({ date, sport: 'run', minutes, km: 5 })
    expect(fiveKmChange([run('2026-01-10', 27), run('2026-01-01', 28)])).toBe(-60)
    expect(fiveKmChange([run('2026-01-01', 28)])).toBeNull()
  })

  it('lisse le poids', () => {
    const trend = weightTrend([
      { date: '2026-01-02', kg: 82 },
      { date: '2026-01-01', kg: 80 },
    ])
    expect(trend.map(({ trendKg }) => trendKg)).toEqual([80, 80.5])
  })
})

describe('sports choisis', () => {
  const saved = (values: Partial<SavedSport & { id: string }>) => ({
    id: 'run',
    name: 'Course à pied',
    hasDistance: true,
    color: 'blue' as const,
    zones: null,
    isArchived: false,
    createdAt: 0,
    ...values,
  })
  const activeNames = (sports: ReturnType<typeof buildSports>) =>
    sports.filter(({ isActive }) => isActive).map(({ name }) => name)

  it('répartit toute la charge de chaque sport du catalogue', () => {
    for (const { shares } of SPORT_PRESETS) {
      expect(Object.values(shares).reduce((sum, share) => sum + share, 0)).toBeCloseTo(1)
    }
  })

  it('démarre sans sport, et garde ceux des séances déjà notées', () => {
    expect(activeNames(buildSports([], new Set()))).toEqual([])
    expect(activeNames(SPORTS)).toEqual(['Salle + sac', 'Karaté + boxe', 'Course à pied', 'Vélo'])
  })

  it('suit les choix : renommé, retiré, créé', () => {
    const sports = buildSports(
      [
        saved({ id: 'combat', name: 'Boxe thaï' }),
        saved({ isArchived: true }),
        saved({ id: 'uuid', name: 'Handball', zones: ['sho', 'thi'] }),
      ],
      new Set(['run']),
    )
    expect(activeNames(sports)).toEqual(['Boxe thaï', 'Handball'])
    expect(sports.find(({ id }) => id === 'run')!.name).toBe('Course à pied')
    const shares = zoneShares(session({ sport: 'uuid' }), sports)
    expect([shares.sho, shares.thi, shares.abs]).toEqual([0.5, 0.5, 0])
  })

  it('reconnaît un sport créé dans une séance écrite', () => {
    const sports = buildSports([saved({ id: 'uuid', name: 'Handball' })], new Set())
    expect(parseSessionText('handball 1 h dur', sports).sport).toBe('uuid')
  })

  it('donne une couleur libre, sinon la moins utilisée', () => {
    expect(pickColor(['orange'], 'blue')).toBe('blue')
    expect(pickColor(['orange', 'blue'], 'blue')).toBe('violet')
    expect(pickColor(['orange', 'violet', 'blue', 'green', 'orange'])).toBe('violet')
  })
})

describe('thèmes', () => {
  const MIN_TEXT_CONTRAST = 4.5
  const colorOf = (name: string, theme: string) => {
    const values: Record<string, string | undefined> = tokens.color.tokens.find((token) => token.name === name)!.value
    return (values[theme] ?? values.clair)!
  }
  const luminance = (hex: string) => {
    const [red, green, blue] = [1, 3, 5].map((start) => {
      const channel = parseInt(hex.slice(start, start + 2), 16) / 255
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!
  }
  const contrast = (first: string, second: string) => {
    const [dark, light] = [luminance(first), luminance(second)].sort((a, b) => a - b)
    return (light! + 0.05) / (dark! + 0.05)
  }

  for (const { id, name } of tokens.color.themes) {
    it(`${name} : les textes restent lisibles`, () => {
      const pairs = [
        ['charbon', 'marque'],
        ['marque-fonce', 'blanc'],
        ['texte-doux', 'piste'],
        ['texte-doux', 'blanc'],
        ['blanc', 'charbon-moyen'],
      ] as const
      for (const [text, background] of pairs) {
        expect(contrast(colorOf(text, id), colorOf(background, id))).toBeGreaterThanOrEqual(
          MIN_TEXT_CONTRAST,
        )
      }
    })

    it(`${name} : le CSS reprend les couleurs de la charte`, () => {
      const cssId = id === 'clair' ? 'orange' : id
      expect(isThemeId(cssId)).toBe(true)
      const block = tokensCss.split(`[data-theme='${cssId}'] {`)[1]!.split('}')[0]!
      const themed = tokens.color.tokens.filter(({ value }) => 'blue' in value)
      expect(themed).toHaveLength(block.trim().split('\n').length)
      for (const token of themed) expect(block).toContain(`--${token.name}: ${colorOf(token.name, id)};`)
    })
  }

  it('refuse un thème inconnu', () => {
    expect(isThemeId('rouge')).toBe(false)
    expect(isThemeId(null)).toBe(false)
  })
})

describe('questionnaire', () => {
  it('ne demande pas de rythme pour rester stable', () => {
    expect(askedQuestions(true).some(({ id }) => id === 'rate')).toBe(true)
    expect(askedQuestions(false).some(({ id }) => id === 'rate')).toBe(false)
  })

  it('reprend à la première question sans réponse et remplit l’assiette par chapitre', () => {
    const asked = askedQuestions(true)
    const answered = ['theme', 'sports', 'sessions', 'weight']
    expect(pendingQuestions(asked, answered)[0]!.id).toBe('goal')
    expect(filledChapters(asked, answered)).toEqual([true, false, false, false])
  })

  it('déduit l’objectif du poids visé', () => {
    expect(weightGoalOf(70, 75)).toBe('lose')
    expect(weightGoalOf(75, 75)).toBe('keep')
    expect(weightGoalOf(80, 75)).toBe('gain')
    expect(weightGoalOf(null, 75)).toBeNull()
  })
})

describe('séances types et séances notées après coup', () => {
  const squat = exercise({ name: 'Squat', sets: [false, false, false] })
  const custom = exercise({ name: 'Tirage maison', zone: 'bac', sets: [true, false] })

  const doneStates = (item: Exercise) => item.sets.map(({ isDone }) => isDone)

  it('remet toutes les séries à faire, sans modifier la séance type', () => {
    const source = [custom]
    expect(doneStates(withAllSets(source, false)[0]!)).toEqual([false, false])
    expect(doneStates(source[0]!)).toEqual([true, false])
  })

  it('compte tout ce qui était prévu si rien n’est coché', () => {
    expect(doneStates(completeExercises([squat])[0]!)).toEqual([true, true, true])
  })

  it('garde seulement les séries faites s’il y en a', () => {
    expect(completeExercises([squat, custom])).toEqual([{ ...custom, sets: [custom.sets[0]] }])
    expect(completeExercises([])).toEqual([])
  })

  it('retrouve un exercice créé dans une séance type', () => {
    expect(customExercises([{ exercises: [squat, custom] }])).toEqual([
      { name: 'Tirage maison', zone: 'bac' },
    ])
  })

  it('valide une séance type et refuse un nom vide', () => {
    const template = { name: 'Haut du corps', exercises: [squat], createdAt: 1 }
    expect(recordSchemas.sessionTemplate.safeParse(template).success).toBe(true)
    expect(recordSchemas.sessionTemplate.safeParse({ ...template, name: ' ' }).success).toBe(false)
  })
})

describe('séries de charges et de répétitions différentes', () => {
  const pyramid: Exercise = {
    name: 'Squat',
    zone: null,
    sets: [
      { reps: 10, loadKg: 60, isDone: true },
      { reps: 8, loadKg: 70, isDone: true },
      { reps: 6, loadKg: 80, isDone: false },
    ],
  }

  it('calcule le total soulevé série par série', () => {
    expect(liftedKg([pyramid])).toBe(10 * 60 + 8 * 70)
  })

  it('suit la série faite la plus lourde', () => {
    const done = session({ exercises: [pyramid] })
    expect(exerciseProgress([done], 'load')[0]!.points[0]!.value).toBe(70)
  })

  it('reprend chaque série la fois suivante', () => {
    const next = startExercise('Squat', null, pyramid)
    expect(next.sets.map(({ reps, loadKg }) => [reps, loadKg])).toEqual([[10, 60], [8, 70], [6, 80]])
    expect(next.sets.some(({ isDone }) => isDone)).toBe(false)
  })

  it('change une seule série, et copie la dernière pour en ajouter une', () => {
    const changed = changeSet(pyramid, 1, { loadKg: 72.5 })
    expect(changed.sets.map(({ loadKg }) => loadKg)).toEqual([60, 72.5, 80])
    expect(addSet(pyramid).sets.at(-1)).toEqual(pyramid.sets[2])
  })

  it('règle ensemble les séries à faire, sans toucher celles déjà faites', () => {
    expect(stepSets(pyramid, 'loadKg', 1).sets.map(({ loadKg }) => loadKg)).toEqual([60, 70, 82.5])
  })

  it('garde les écarts et les limites en réglant toutes les séries', () => {
    const [template] = withAllSets([pyramid], false)
    expect(stepSets(template!, 'reps', 1).sets.map(({ reps }) => reps)).toEqual([11, 9, 7])
    const light = exercise({ reps: 1, loadKg: 0, sets: [false] })
    expect(stepSets(light, 'loadKg', -1).sets[0]!.loadKg).toBe(0)
    expect(stepSets(light, 'reps', -1).sets[0]!.reps).toBe(1)
  })

  it('résume les valeurs', () => {
    expect(loadRange(pyramid.sets)).toBe('60–80\u00a0kg')
    expect(loadRange([pyramid.sets[0]!])).toBe('60\u00a0kg')
    expect(repsRange(pyramid, pyramid.sets)).toBe('6–10 reps')
  })

  it('convertit une séance enregistrée avant les charges par série', () => {
    const old = { name: 'Squat', zone: null, reps: 8, loadKg: 60, sets: [true, false] }
    const parsed = recordSchemas.session.parse({ ...session({}), exercises: [old] })
    expect(parsed.exercises).toEqual([exercise({ name: 'Squat', sets: [true, false] })])
    expect(recordSchemas.session.parse(parsed)).toEqual(parsed)
  })
})

describe('visite guidée', () => {
  const phone = { width: 390, height: 844 }
  const bubble = { width: 358, height: 220 }
  const place = (left: number, top: number, width: number, height: number, screen = phone) =>
    placeBubble({ left, top, width, height }, bubble, screen)

  it('commence par un message seul, au centre', () => {
    expect(TOUR_STEPS[0]!.target).toBeNull()
    expect(placeBubble(null, bubble, phone)).toEqual({ left: 16, top: 312 })
  })

  it('se met sous l’élément, sinon au-dessus', () => {
    expect(place(20, 100, 176, 318)).toEqual({ left: 16, top: 438 })
    expect(place(20, 700, 350, 54)).toEqual({ left: 16, top: 460 })
  })

  it('passe à côté d’un élément haut sur ordinateur', () => {
    const desktop = { width: 1440, height: 900 }
    expect(place(1040, 100, 400, 700, desktop)).toEqual({ left: 662, top: 100 })
    expect(place(20, 100, 400, 700, desktop)).toEqual({ left: 440, top: 100 })
  })

  it('reste dans l’écran quand la place manque', () => {
    expect(place(0, 60, 390, 760)).toEqual({ left: 16, top: 608 })
  })
})

describe('formats et dates', () => {
  it('écrit les nombres à la française', () => {
    expect(formatNumber(1400)).toBe('1\u00a0400')
    expect(formatDecimal(62.5)).toBe('62,5')
    expect(formatDuration(75)).toBe('1\u00a0h\u00a015')
    expect(formatDuration(45)).toBe('45\u00a0min')
  })

  it('lit une saisie', () => {
    expect(parsePositive('62,5')).toBe(62.5)
    expect(parsePositive('1 400')).toBe(1400)
    expect(parsePositive('abc')).toBe(0)
    expect(parsePositive('-3')).toBe(0)
  })

  it('compte les jours malgré les changements d’heure et d’année', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30')
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2)
    expect(weekdayIndex(MONDAY)).toBe(0)
    expect(startOfWeek('2027-01-03')).toBe(MONDAY)
  })
})

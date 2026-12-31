import type { Exercise, Session, ZoneId } from '@forme/shared'
import { computed, ref } from 'vue'
import { deleteRecord, findRecord, saveRecord, type WithId } from '@/data/records'
import { addDays, DAYS_PER_WEEK, startOfWeek, weekDates } from '@/domain/dates'
import { completeExercises, makeSets, measureMinutes, startExercise, withAllSets } from '@/domain/exercises'
import { lastDetailedSession, lastExercise } from '@/domain/progress'
import { activateSport, sessions } from './useSports'
import { today } from './useToday'

export type SavedSession = WithId<Session>

const DEFAULT_GYM_MINUTES = 60
const DEFAULT_EFFORT = 6

export { sessions }

/** 0 : cette semaine, -1 : la semaine passée, 1 : la prochaine. */
export const weekOffset = ref(0)
export const currentMonday = computed(() => startOfWeek(today.value))
export const shownMonday = computed(() =>
  addDays(currentMonday.value, weekOffset.value * DAYS_PER_WEEK),
)

const sessionsOfWeek = (monday: string) => {
  const dates = weekDates(monday)
  return sessions.value
    .filter((session) => dates.includes(session.date))
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt)
}
export const shownSessions = computed(() => sessionsOfWeek(shownMonday.value))
export const currentSessions = computed(() => sessionsOfWeek(currentMonday.value))
export const doneSessions = computed(() => sessions.value.filter((session) => session.isDone))
/** Séances qui comptent dans la projection : faites, ou prévues à partir d'aujourd'hui. */
export const expectedSessions = computed(() =>
  sessions.value.filter((session) => session.isDone || session.date >= today.value),
)

const hasStarted = (session: Session) =>
  session.exercises.some((exercise) => exercise.sets.some(Boolean))

/** Séance de salle à remplir : celle du jour, ou celle commencée hier soir. */
export const gymSession = computed<SavedSession | null>(() => {
  const open = sessions.value.filter((session) => session.sport === 'gym' && !session.isDone)
  const yesterday = addDays(today.value, -1)
  return (
    open.find((session) => session.date === today.value) ??
    open.find((session) => session.date === yesterday && hasStarted(session)) ??
    null
  )
})

export async function saveSession(session: Session, id: string = crypto.randomUUID()) {
  await saveRecord('session', id, session)
  return id
}
export const removeSession = (id: string) => deleteRecord('session', id)

export async function startGymSession(): Promise<void> {
  if (gymSession.value) return
  await activateSport('gym')
  await saveSession({
    date: today.value,
    sport: 'gym',
    minutes: DEFAULT_GYM_MINUTES,
    effort: DEFAULT_EFFORT,
    km: 0,
    isDone: false,
    exercises: [],
    startedAt: null,
    createdAt: Date.now(),
  })
}

export const previousGymSession = computed(() => lastDetailedSession(sessions.value))
export const previousExercise = (name: string) => lastExercise(sessions.value, name)

async function updateGym(changes: Partial<Session>): Promise<void> {
  if (!gymSession.value) return
  const { id, ...session } = gymSession.value
  await saveSession({ ...session, ...changes }, id)
}

export const addExercise = (name: string, zone: ZoneId | null) =>
  updateGym({
    exercises: [
      ...(gymSession.value?.exercises ?? []),
      startExercise(name, zone, previousExercise(name)),
    ],
  })

export const repeatPreviousSession = () =>
  updateGym({
    exercises: (previousGymSession.value?.exercises ?? []).map((exercise) =>
      startExercise(exercise.name, exercise.zone, exercise),
    ),
  })

/** Remplit la séance du jour, sans toucher à une séance qui a déjà des exercices. */
export async function startFromTemplate(exercises: Exercise[]): Promise<void> {
  await startGymSession()
  if (!gymSession.value?.exercises.length) {
    await updateGym({ exercises: withAllSets(exercises, false) })
  }
}

export async function updatePastExercises(id: string, exercises: Exercise[]): Promise<void> {
  const session = findRecord('session', id)
  if (session) await saveSession({ ...session, exercises }, id)
}

export async function addPastExercise(
  id: string,
  name: string,
  zone: ZoneId | null,
): Promise<void> {
  const added = startExercise(name, zone, previousExercise(name))
  await updatePastExercises(id, [
    ...(findRecord('session', id)?.exercises ?? []),
    { ...added, sets: makeSets(added.sets.length, true) },
  ])
}

/** Prépare une séance enregistrée comme faite pour le détail de ses exercices. */
export const completePastExercises = (id: string) =>
  updatePastExercises(id, completeExercises(findRecord('session', id)?.exercises ?? []))

export const updateExercise = (index: number, changes: Partial<Exercise>) =>
  updateGym({
    exercises: gymSession.value!.exercises.map((exercise, position) =>
      position === index ? { ...exercise, ...changes } : exercise,
    ),
  })

export const removeExercise = (index: number) =>
  updateGym({
    exercises: gymSession.value!.exercises.filter((_, position) => position !== index),
  })

export const toggleSet = (exerciseIndex: number, setIndex: number) => {
  const session = gymSession.value!
  return updateGym({
    startedAt: session.startedAt ?? Date.now(),
    exercises: session.exercises.map((exercise, position) =>
      position === exerciseIndex
        ? {
            ...exercise,
            sets: exercise.sets.map((isDone, index) => (index === setIndex ? !isDone : isDone)),
          }
        : exercise,
    ),
  })
}

export const measuredGymMinutes = () =>
  gymSession.value
    ? measureMinutes(gymSession.value.exercises, gymSession.value.startedAt, Date.now())
    : 0

export const finishGymSession = (effort: number, minutes: number) =>
  updateGym({
    isDone: true,
    effort,
    minutes,
    exercises: gymSession.value!.exercises.filter((exercise) => exercise.sets.some(Boolean)),
  })

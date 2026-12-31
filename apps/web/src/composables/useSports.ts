import type { SavedSport, ZoneId } from '@forme/shared'
import { computed } from 'vue'
import { findRecord, listOf, saveRecord } from '@/data/records'
import { normalizeText } from '@/domain/format'
import { buildSports, pickColor, UNKNOWN_SPORT, type Sport } from '@/domain/sports'

export const sessions = listOf('session')
const savedSports = listOf('sport')

const usedSportIds = computed(() => new Set(sessions.value.map(({ sport }) => sport)))
export const allSports = computed(() => buildSports(savedSports.value, usedSportIds.value))
export const activeSports = computed(() => allSports.value.filter(({ isActive }) => isActive))
const sportsById = computed(() => new Map(allSports.value.map((sport) => [sport.id, sport])))

export const findSport = (id: string): Sport => sportsById.value.get(id) ?? UNKNOWN_SPORT

export interface SportDetails {
  name: string
  hasDistance: boolean
  zones: ZoneId[] | null
}

const freeColor = (wanted?: Sport['color']) =>
  pickColor(
    activeSports.value.map(({ color }) => color),
    wanted,
  )

async function saveSport(id: string, changes: Partial<SavedSport>): Promise<void> {
  const sport = findSport(id)
  const saved = findRecord('sport', id)
  await saveRecord('sport', id, {
    name: sport.name,
    hasDistance: sport.hasDistance,
    color: sport.isActive ? sport.color : freeColor(sport.color),
    zones: saved?.zones ?? null,
    isArchived: false,
    createdAt: saved?.createdAt ?? Date.now(),
    ...changes,
  })
}

export async function activateSport(id: string): Promise<void> {
  if (!findSport(id).isActive) await saveSport(id, { isArchived: false })
}

/** Un sport retiré est archivé, jamais supprimé : ses séances gardent leur nom. */
export const toggleSport = (sport: Sport) => saveSport(sport.id, { isArchived: sport.isActive })

/** Sans id, crée un sport. */
export const saveSportDetails = (id: string | null, details: SportDetails) =>
  id
    ? saveSport(id, details)
    : saveSport(crypto.randomUUID(), { ...details, color: freeColor() })

/** Zones enregistrées, ou null si le sport suit la répartition du catalogue. */
export const savedZones = (id: string) => findRecord('sport', id)?.zones ?? null

export const isNameTaken = (name: string, exceptId: string | null) =>
  activeSports.value.some(
    (sport) => sport.id !== exceptId && normalizeText(sport.name) === normalizeText(name),
  )

import { ref } from 'vue'
import { findRecord, saveRecord } from '@/data/records'

const TOUR_ID = 'tour'

export const isTourOpen = ref(false)

export const startTour = () => {
  isTourOpen.value = true
}

/** À n'appeler qu'après une synchronisation : un appareil neuf ignore encore qu'elle a été vue. */
export function startTourIfUnseen(): void {
  if (!findRecord('tour', TOUR_ID)) startTour()
}

/** Vue ou passée, la visite ne s'ouvre plus seule, sur aucun appareil du compte. */
export async function closeTour(): Promise<void> {
  isTourOpen.value = false
  await saveRecord('tour', TOUR_ID, { seenAt: Date.now() })
}

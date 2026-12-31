import { ref } from 'vue'
import { toIsoDate } from '@/domain/dates'

const CHECK_INTERVAL_MS = 30_000

/** Le jour en cours. Il change à minuit ou quand l'app revient à l'écran. */
export const today = ref(toIsoDate(new Date()))

const refresh = () => {
  today.value = toIsoDate(new Date())
}
setInterval(refresh, CHECK_INTERVAL_MS)
document.addEventListener('visibilitychange', refresh)

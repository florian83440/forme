import { ref } from 'vue'

/** Même seuil que dans styles/base.css. */
const query = window.matchMedia('(min-width: 1180px)')

export const isWide = ref(query.matches)
query.addEventListener('change', () => {
  isWide.value = query.matches
})

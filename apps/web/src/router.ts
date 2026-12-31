import { createRouter, createWebHistory } from 'vue-router'
import AddPanel from './panels/AddPanel.vue'
import ExercisePicker from './panels/ExercisePicker.vue'
import SessionFormPanel from './panels/SessionFormPanel.vue'
import AccountView from './views/AccountView.vue'
import DashboardView from './views/DashboardView.vue'
import GymView from './views/GymView.vue'
import PastSessionView from './views/PastSessionView.vue'
import ReviewView from './views/ReviewView.vue'
import SportView from './views/SportView.vue'
import TemplateView from './views/TemplateView.vue'
import TodayView from './views/TodayView.vue'
import TrackView from './views/TrackView.vue'
import WeekView from './views/WeekView.vue'

// Le lecteur de codes-barres est lourd : il ne se charge qu'à l'ouverture du scan.
const ScanPanel = () => import('./panels/ScanPanel.vue')

/**
 * Chaque adresse décrit les deux mises en page :
 * « default » remplit l'écran du téléphone, « page » et « panel » se partagent l'ordinateur.
 */
export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'today',
      components: { default: TodayView, page: DashboardView, panel: AddPanel },
      meta: { title: 'Aujourd’hui', tab: 'today', section: 'today' },
    },
    {
      path: '/noter',
      name: 'add',
      components: { default: AddPanel, page: DashboardView, panel: AddPanel },
      meta: { title: 'Noter', tab: 'add', section: 'today' },
    },
    {
      path: '/scanner',
      name: 'scan',
      components: { default: ScanPanel, page: DashboardView, panel: ScanPanel },
      meta: { title: 'Scanner', tab: 'add', section: 'today' },
    },
    {
      path: '/sport',
      name: 'week',
      components: { default: SportView, page: WeekView, panel: SessionFormPanel },
      meta: { title: 'Semaine de sport', tab: 'sport', section: 'week' },
    },
    {
      path: '/sport/ajouter',
      name: 'session-form',
      components: { default: SessionFormPanel, page: WeekView, panel: SessionFormPanel },
      meta: { title: 'Séance', tab: 'sport', section: 'week' },
    },
    {
      path: '/sport/charge',
      name: 'load',
      components: { default: SportView, page: TrackView },
      meta: { title: 'Charge', tab: 'sport', section: 'track' },
    },
    {
      path: '/sport/corps',
      name: 'body',
      components: { default: SportView, page: TrackView },
      meta: { title: 'Corps', tab: 'sport', section: 'track' },
    },
    {
      path: '/seance',
      name: 'gym',
      components: { default: GymView, page: GymView, panel: ExercisePicker },
      meta: { title: 'Séance en cours', tab: 'sport', section: 'gym', needsGymSession: true },
    },
    {
      path: '/seance/exercices',
      name: 'exercise-picker',
      components: { default: ExercisePicker, page: GymView, panel: ExercisePicker },
      meta: { title: 'Ajouter un exercice', tab: 'sport', section: 'gym', needsGymSession: true },
    },
    {
      path: '/seance/types',
      name: 'templates',
      components: { default: GymView, page: GymView },
      meta: { title: 'Séances types', tab: 'sport', section: 'gym' },
    },
    {
      path: '/seance/types/:id',
      name: 'template',
      components: { default: TemplateView, page: TemplateView, panel: ExercisePicker },
      meta: { title: 'Séance type', tab: 'sport', section: 'gym', edits: 'template' },
    },
    {
      path: '/seance/types/:id/exercices',
      name: 'template-exercises',
      components: { default: ExercisePicker, page: TemplateView, panel: ExercisePicker },
      meta: { title: 'Ajouter un exercice', tab: 'sport', section: 'gym', edits: 'template' },
    },
    {
      path: '/sport/seance/:id',
      name: 'past-session',
      components: { default: PastSessionView, page: PastSessionView, panel: ExercisePicker },
      meta: { title: 'Séance faite', tab: 'sport', section: 'week', edits: 'past-session' },
    },
    {
      path: '/sport/seance/:id/exercices',
      name: 'past-session-exercises',
      components: { default: ExercisePicker, page: PastSessionView, panel: ExercisePicker },
      meta: { title: 'Ajouter un exercice', tab: 'sport', section: 'week', edits: 'past-session' },
    },
    {
      path: '/bilan',
      name: 'review',
      components: { default: ReviewView, page: ReviewView },
      meta: { title: 'Bilan', tab: 'review', section: 'review' },
    },
    {
      path: '/profil',
      name: 'profile',
      components: { default: AccountView, page: AccountView },
      meta: { title: 'Profil et objectifs', tab: 'today', section: 'account' },
    },
    {
      path: '/compte',
      name: 'account',
      components: { default: AccountView, page: AccountView },
      meta: { title: 'Mon compte', tab: 'today', section: 'account' },
    },
    { path: '/:rest(.*)*', redirect: '/' },
  ],
})

router.afterEach((to) => {
  document.title = `${String(to.meta.title)} · Forme`
})

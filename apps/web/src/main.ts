import '@fontsource-variable/lexend/wght.css'
import '@root/docs/charte/tokens.css'
import './styles/base.css'
import { registerSW } from 'virtual:pwa-register'
import { createApp } from 'vue'
import App from './App.vue'
import { startTheme } from './composables/useTheme'
import { openApp } from './data/account'
import { router } from './router'

registerSW({ immediate: true })
startTheme()
createApp(App).use(router).mount('#app')
void openApp()

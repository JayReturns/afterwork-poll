import { createApp } from 'vue'
import { createPinia } from 'pinia'

import '@fontsource-variable/roboto'
import App from './App.vue'
import router from './router'
import { i18n } from './plugins/i18n'
import vuetify from './plugins/vuetify'
import './assets/main.css'

const app = createApp(App)

app.use(vuetify)
app.use(i18n)
app.use(createPinia())
app.use(router)

app.mount('#app')

import { createApp } from 'vue'
import yhqemojiV3 from './index.js'
import App from './App.vue'

const app = createApp(App)
app.use(yhqemojiV3)
app.mount('#app')

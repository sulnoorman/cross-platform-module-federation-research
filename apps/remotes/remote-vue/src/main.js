import { createApp } from 'vue'
import VueActivityCard from './exposes/VueActivityCard.vue'

createApp(VueActivityCard, {
  hostName: 'Standalone Preview',
  selectedCount: 2,
  onPing: (payload) => console.log('[remote-vue standalone ping]', payload),
}).mount('#app')

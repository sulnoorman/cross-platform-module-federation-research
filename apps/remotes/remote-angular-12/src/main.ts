import { mount } from './exposes/mountAdapter'

const root = document.getElementById('app')
if (root) {
  mount(root, 'StatusCard', {
    hostName: 'Standalone',
    selectedCount: 2,
    onAction: (e: any) => console.log('Event:', e),
  })
}

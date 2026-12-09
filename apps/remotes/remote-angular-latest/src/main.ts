import { mountAngularComponent } from './exposes/mountAdapter'

const root = document.getElementById('app')
if (root) {
  mountAngularComponent(root, 'NgMetricWidget', {
    hostName: 'Standalone Preview',
    selectedCount: 2,
    onAction: (payload: unknown) =>
      console.log('[remote-angular-latest standalone action]', payload),
  })
}

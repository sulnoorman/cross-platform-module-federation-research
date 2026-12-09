import { createApp, h, reactive } from 'vue'
import VueActivityCard from './VueActivityCard.vue'

const COMPONENT_REGISTRY = {
  VueActivityCard,
}

export const AVAILABLE_COMPONENTS = Object.keys(COMPONENT_REGISTRY)

export function mountVueComponent(container, componentName, initialProps = {}) {
  if (!container) {
    throw new Error('[remote-vue/mountAdapter] Target container element is required.')
  }

  const Component = COMPONENT_REGISTRY[componentName]
  if (!Component) {
    throw new Error(
      `[remote-vue/mountAdapter] Unknown component "${componentName}". Available: ${AVAILABLE_COMPONENTS.join(', ')}`
    )
  }

  const reactiveProps = reactive({ ...initialProps })
  const app = createApp({
    render() {
      return h(Component, reactiveProps)
    },
  })

  app.mount(container)
  let isUnmounted = false

  return {
    update(nextProps = {}) {
      if (isUnmounted) return
      Object.assign(reactiveProps, nextProps)
    },
    unmount() {
      if (isUnmounted) return
      isUnmounted = true
      app.unmount()
    },
  }
}

export const mount = mountVueComponent
export default mountVueComponent

import React from 'react'
import { createRoot } from 'react-dom/client'
import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import { RemoteProvider } from '@/core/RemoteProvider'
import DirectoryPickerModal from './DirectoryPickerModal'
import DirectoryItemRow from './DirectoryItemRow'

const COMPONENT_REGISTRY = {
  DirectoryPickerModal,
  DirectoryItemRow,
}

export const AVAILABLE_COMPONENTS = Object.keys(COMPONENT_REGISTRY)

/**
 * Imperative mount adapter for non-React hosts (Vue, Angular, Vanilla JS).
 *
 * @param {HTMLElement} container - Target DOM element to mount into
 * @param {'DirectoryPickerModal' | 'DirectoryItemRow'} componentName
 * @param {Record<string, any>} initialProps
 * @returns {{ update: (nextProps?: Record<string, any>) => void, unmount: () => void }}
 */
export function mountReactComponent(container, componentName, initialProps = {}) {
  if (!container) {
    throw new Error('[remote-react/mountAdapter] Target container element is required.')
  }

  const Component = COMPONENT_REGISTRY[componentName]
  if (!Component) {
    throw new Error(
      `[remote-react/mountAdapter] Unknown component "${componentName}". Available: ${AVAILABLE_COMPONENTS.join(', ')}`
    )
  }

  const root = createRoot(container)
  let currentProps = { ...initialProps }
  let isUnmounted = false

  const render = (propsToRender) => {
    if (isUnmounted) return
    root.render(
      <TooltipPrimitive.Provider>
        <RemoteProvider>
          <Component {...propsToRender} />
        </RemoteProvider>
      </TooltipPrimitive.Provider>
    )
  }

  render(currentProps)

  return {
    update(nextProps = {}) {
      if (isUnmounted) return
      currentProps = { ...nextProps }
      render(currentProps)
    },
    unmount() {
      if (isUnmounted) return
      isUnmounted = true
      root.unmount()
    },
  }
}

export const mount = mountReactComponent
export default mountReactComponent

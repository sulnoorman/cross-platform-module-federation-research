import '@angular/compiler'
import {
  ApplicationRef,
  ComponentRef,
  Type,
  createComponent,
  provideExperimentalZonelessChangeDetection,
} from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { NgMetricWidgetComponent } from './NgMetricWidget.component'

const COMPONENT_REGISTRY: Record<string, Type<any>> = {
  NgMetricWidget: NgMetricWidgetComponent,
}

export const AVAILABLE_COMPONENTS = Object.keys(COMPONENT_REGISTRY)

let sharedAppPromise: Promise<ApplicationRef> | null = null

function getAngularApp(): Promise<ApplicationRef> {
  if (!sharedAppPromise) {
    sharedAppPromise = createApplication({
      providers: [provideExperimentalZonelessChangeDetection()],
    }).catch((err) => {
      sharedAppPromise = null
      throw err
    })
  }
  return sharedAppPromise
}

export function mountAngularComponent(
  container: HTMLElement,
  componentName: string,
  initialProps: Record<string, unknown> = {}
) {
  if (!container) {
    throw new Error(
      '[remote-angular-latest/mountAdapter] Target container element is required.'
    )
  }

  const ComponentType = COMPONENT_REGISTRY[componentName]
  if (!ComponentType) {
    throw new Error(
      `[remote-angular-latest/mountAdapter] Unknown component "${componentName}". Available: ${AVAILABLE_COMPONENTS.join(', ')}`
    )
  }

  let isUnmounted = false
  let latestProps: Record<string, unknown> = { ...initialProps }
  let compRef: ComponentRef<any> | null = null
  let appRefInstance: ApplicationRef | null = null
  const hostEl = document.createElement('div')
  container.appendChild(hostEl)

  const syncProps = (props: Record<string, unknown>) => {
    if (!compRef) return
    if (typeof compRef.instance.applyExternalProps === 'function') {
      compRef.instance.applyExternalProps(props)
    }
    compRef.changeDetectorRef.detectChanges()
  }

  getAngularApp()
    .then((appRef) => {
      if (isUnmounted) return
      appRefInstance = appRef
      compRef = createComponent(ComponentType, {
        environmentInjector: appRef.injector,
        hostElement: hostEl,
      })
      appRef.attachView(compRef.hostView)
      syncProps(latestProps)
    })
    .catch((err) => {
      console.error('[remote-angular-latest/mountAdapter] Bootstrap failed:', err)
    })

  return {
    update(nextProps: Record<string, unknown> = {}) {
      if (isUnmounted) return
      latestProps = { ...nextProps }
      syncProps(latestProps)
    },
    unmount() {
      if (isUnmounted) return
      isUnmounted = true
      if (compRef && appRefInstance) {
        appRefInstance.detachView(compRef.hostView)
        compRef.destroy()
        compRef = null
      }
      hostEl.remove()
    },
  }
}

export const mount = mountAngularComponent
export default mountAngularComponent

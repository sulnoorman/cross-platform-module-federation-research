import {
  ApplicationRef,
  ComponentFactoryResolver,
  ComponentRef,
  NgModuleRef,
  NgZone,
} from '@angular/core'
import { platformBrowserDynamic } from '@angular/platform-browser-dynamic'
import { RemoteModule } from './remote.module'
import { StatusCardComponent } from './status-card.component'

const COMPONENTS: Record<string, any> = {
  StatusCard: StatusCardComponent,
}

let modulePromise: Promise<NgModuleRef<RemoteModule>> | null = null

async function getModule() {
  // Load zone.js hanya jika host (React/Vue) belum memuatnya
  if (!(window as any).Zone) {
    // @ts-ignore zone.d.ts tidak punya export di TS 4.3, valid sebagai side-effect import
    await import('zone.js')
  }
  if (!modulePromise) {
    modulePromise = platformBrowserDynamic().bootstrapModule(RemoteModule)
  }
  return modulePromise
}

export function mount(container: HTMLElement, name: string, initialProps: any = {}) {
  const Component = COMPONENTS[name]
  if (!Component) throw new Error(`Komponen "${name}" tidak ditemukan`)

  const slot = document.createElement('div')
  container.appendChild(slot)

  let ref: ComponentRef<any> | null = null
  let appRef: ApplicationRef | null = null
  let zone: NgZone | null = null
  let latestProps = initialProps
  let destroyed = false

  const applyProps = (props: any) => {
    if (!ref || !zone) return
    zone.run(() => {
      Object.assign(ref!.instance, props)
      ref!.changeDetectorRef.detectChanges()
    })
  }

  getModule().then((mod) => {
    if (destroyed) return
    const resolver = mod.injector.get(ComponentFactoryResolver)
    appRef = mod.injector.get(ApplicationRef)
    zone = mod.injector.get(NgZone)

    zone.run(() => {
      const factory = resolver.resolveComponentFactory(Component)
      ref = factory.create(mod.injector, [], slot)
      appRef!.attachView(ref.hostView)
      applyProps(latestProps)
    })
  })

  return {
    update(nextProps: any = {}) {
      latestProps = nextProps
      applyProps(nextProps)
    },
    unmount() {
      destroyed = true
      if (ref && appRef) {
        appRef.detachView(ref.hostView)
        ref.destroy()
      }
      slot.remove()
    },
  }
}

export default mount

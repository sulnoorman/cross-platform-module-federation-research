import {
  ApplicationRef,
  ComponentFactoryResolver,
  ComponentRef,
  NgModuleRef,
  NgZone,
} from '@angular/core'
import { platformBrowserDynamic } from '@angular/platform-browser-dynamic'
import { NavigationEnd, Router } from '@angular/router'
import { Subscription } from 'rxjs'
import { RemoteModule } from './remote.module'
import { RemoteShellComponent } from './remote-shell.component'
import { StatusCardComponent } from './status-card.component'

const COMPONENTS: Record<string, any> = {
  StatusCard: StatusCardComponent,
  RemoteRouter: RemoteShellComponent,
}

let modulePromise: Promise<NgModuleRef<RemoteModule>> | null = null

async function getModule() {
  if (!(window as any).Zone) {
    // @ts-ignore zone.d.ts tidak punya export di TS 4.3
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
  let router: Router | null = null
  let routerSub: Subscription | null = null
  let latestProps = initialProps
  let destroyed = false

  const applyProps = (props: any, forceRoute = false) => {
    if (!ref || !zone) return
    zone.run(() => {
      Object.assign(ref!.instance, props)
      ref!.changeDetectorRef.detectChanges()

      if (name === 'RemoteRouter' && router) {
        const target = props.routePath || '/'
        if (forceRoute || router.url !== target) {
          router
            .navigateByUrl(target, { skipLocationChange: true })
            .then(() => ref?.changeDetectorRef.detectChanges())
        }
      }
    })
  }

  getModule()
    .then((mod) => {
      if (destroyed) return
      const resolver = mod.injector.get(ComponentFactoryResolver)
      appRef = mod.injector.get(ApplicationRef)
      zone = mod.injector.get(NgZone)
      router = mod.injector.get(Router)

      zone.run(() => {
        const factory = resolver.resolveComponentFactory(Component)
        ref = factory.create(mod.injector, [], slot)
        appRef!.attachView(ref.hostView)
        // Jalankan detectChanges dulu agar <router-outlet> terdaftar sebelum navigateByUrl
        ref.changeDetectorRef.detectChanges()

        if (name === 'RemoteRouter' && router) {
          routerSub = router.events.subscribe((ev) => {
            if (ev instanceof NavigationEnd && latestProps?.onNavigate) {
              latestProps.onNavigate(ev.urlAfterRedirects)
            }
          })
        }

        applyProps(latestProps, true)
      })
    })
    .catch((err) => {
      console.error('[remote-angular-12/mountAdapter] Mount error:', err)
    })

  return {
    update(nextProps: any = {}) {
      latestProps = nextProps
      applyProps(nextProps)
    },
    unmount() {
      destroyed = true
      routerSub?.unsubscribe()
      if (ref && appRef) {
        appRef.detachView(ref.hostView)
        ref.destroy()
      }
      slot.remove()
    },
  }
}

export default mount

import { Injectable } from '@angular/core'

export interface MountedRemote {
  update: (nextProps?: Record<string, any>) => void
  unmount: () => void
}

export type MountFn = (
  container: HTMLElement,
  componentName: string,
  initialProps?: Record<string, any>
) => MountedRemote

// Native ESM import with fallback if Webpack 5 intercepts dynamic import()
async function loadEsm(url: string): Promise<any> {
  try {
    return await import(/* webpackIgnore: true */ url)
  } catch {
    return new Function('u', 'return import(u)')(url)
  }
}

@Injectable({ providedIn: 'root' })
export class RemoteLoaderService {
  private cache = new Map<string, Promise<MountFn>>()

  load(url: string): Promise<MountFn> {
    if (!this.cache.has(url)) {
      const promise = this.fetchAdapter(url).catch((err) => {
        this.cache.delete(url)
        throw err
      })
      this.cache.set(url, promise)
    }
    return this.cache.get(url)!
  }

  private async fetchAdapter(url: string): Promise<MountFn> {
    const remote = await loadEsm(url)
    if (remote.init) await remote.init({})

    const factory = await remote.get('./mountAdapter')
    const mod = factory()
    return mod.mount || mod.mountReactComponent || mod.default
  }
}

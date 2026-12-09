import { Injectable } from '@angular/core'

export interface MountedReactInstance {
  update: (nextProps?: Record<string, unknown>) => void
  unmount: () => void
}

export type MountReactComponentFn = (
  container: HTMLElement,
  componentName: string,
  initialProps?: Record<string, unknown>
) => MountedReactInstance

interface FederationRemoteContainer {
  init: (shareScope: Record<string, unknown>) => Promise<void> | void
  get: (
    moduleName: string
  ) => Promise<
    () => {
      mount?: MountReactComponentFn
      mountReactComponent?: MountReactComponentFn
      default?: MountReactComponentFn
    }
  >
}

export const DEFAULT_REMOTE_REACT_URL =
  'http://localhost:5174/assets/remoteEntry.js'

@Injectable({ providedIn: 'root' })
export class RemoteReactLoaderService {
  private readonly cache = new Map<string, Promise<MountReactComponentFn>>()

  loadMountAdapter(
    remoteUrl: string = DEFAULT_REMOTE_REACT_URL
  ): Promise<MountReactComponentFn> {
    const existing = this.cache.get(remoteUrl)
    if (existing) return existing

    const promise = this.fetchMountAdapter(remoteUrl).catch((err) => {
      this.cache.delete(remoteUrl)
      throw err
    })
    this.cache.set(remoteUrl, promise)
    return promise
  }

  private async fetchMountAdapter(
    remoteUrl: string
  ): Promise<MountReactComponentFn> {
    const remote = (await import(
      /* @vite-ignore */ remoteUrl
    )) as unknown as FederationRemoteContainer

    if (typeof remote.init === 'function') {
      await remote.init({})
    }

    const factory = await remote.get('./mountAdapter')
    const adapterModule = factory()
    const mountFn =
      adapterModule.mount ??
      adapterModule.mountReactComponent ??
      adapterModule.default

    if (typeof mountFn !== 'function') {
      throw new Error(
        `[RemoteReactLoaderService] mount() not found in ${remoteUrl} ./mountAdapter`
      )
    }

    return mountFn
  }
}

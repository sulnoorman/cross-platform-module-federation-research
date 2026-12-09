## Konsep Utama

Plugin Vite Module Federation menghasilkan file `remoteEntry.js` berformat **Native ESM (ECMAScript Module)**. Selama browser dan konfigurasi bundler/`tsconfig` host mengizinkan dynamic `import()` ESM serta CORS pada server remote aktif, komponen remote dapat dikonsumsi oleh aplikasi dengan framework apa saja.

```text
Remote App (Vite Build, target: 'esnext')
                  │
                  ▼
     remoteEntry.js (Native ESM)
       export { init, get }
                  │
   ┌──────────────┼──────────────┬──────────────┐
   ▼              ▼              ▼              ▼
Host React    Host Vue 3    Angular 12   Framework Lain
(Vite / ESM)  (Vite / ESM)  (Webpack 5)  (Native ESM)
```

\
### Dua cara konsumsi lintas framework

| Pendekatan | Cara kerja | Rekomendasi |
|----|----|----|
| Renderer di host | Host menginstal renderer framework remote (mis. Angular install `react` & `react-dom`) | Kurang disarankan — menambah dependency asing & rawan bentrok versi |
| `mountAdapter` di remote | Remote mengekspos `./mountAdapter` yang langsung me-mount komponen ke `<div>` milik host dan mengembalikan `{ update, unmount }` | **Disarankan** — host tetap bersih dan kontraknya seragam untuk semua framework |

*(Khusus sesama framework seperti `React -> React`, tetap expose komponen langsung dan gunakan plugin MF di host untuk mengatur `shared` singleton deps.)*


---

## 1. React (Vite) & Vue (Vite)

### 1.1 Setup Remote

#### 1.1.a Menggunakan `@originjs/vite-plugin-federation`

**Step 1 — Install plugin:**

```bash
npm install -D @originjs/vite-plugin-federation
```

\
**Step 2 — Konfigurasi `vite.config.js`:**

```js
import { defineConfig } from 'vite'
import federation from '@originjs/vite-plugin-federation'
import react from '@vitejs/plugin-react' // ganti @vitejs/plugin-vue untuk Vue

export default defineConfig({
  plugins: [
    react(), // ganti vue() untuk Vue
    federation({
      name: 'remoteApp',
      filename: 'remoteEntry.js',
      exposes: {
        './MyWidget': './src/components/MyWidget.jsx',      // untuk sesama framework
        './mountAdapter': './src/exposes/mountAdapter.jsx', // untuk lintas framework
      },
      shared: {
        // React: react & react-dom | Vue: vue
        react: { eager: true, singleton: true, requiredVersion: '^19.1.1' },
        'react-dom': { eager: true, singleton: true, requiredVersion: '^19.1.1' },
      },
    }),
  ],
  build: {
    target: 'esnext',    // wajib untuk output ESM
    cssCodeSplit: false, // gabung CSS agar ikut termuat
  },
  preview: {
    port: 5174,
    cors: true,          // wajib agar host origin lain boleh fetch
  },
})
```

\
**Step 3 — Jalankan remote (wajib build lalu preview):**

```bash
npm run build && npm run preview
```

\
#### 1.1.b Menggunakan `@module-federation/vite` (MF 2.0)

**Step 1 — Install plugin:**

```bash
npm install -D @module-federation/vite
```

\
**Step 2 — Konfigurasi `vite.config.js`:**

```js
import { defineConfig } from 'vite'
import { federation } from '@module-federation/vite'
import react from '@vitejs/plugin-react' // ganti @vitejs/plugin-vue untuk Vue

export default defineConfig({
  plugins: [
    react(), // ganti vue() untuk Vue
    federation({
      name: 'remoteApp',
      filename: 'remoteEntry.js',
      manifest: true, // opsional: generate mf-manifest.json
      exposes: {
        './MyWidget': './src/components/MyWidget.jsx',
        './mountAdapter': './src/exposes/mountAdapter.jsx',
      },
      shared: {
        // React: react & react-dom | Vue: vue
        react: { singleton: true, requiredVersion: '^19.1.1' },
        'react-dom': { singleton: true, requiredVersion: '^19.1.1' },
      },
    }),
  ],
  server: {
    port: 5174,
    cors: true,
    origin: 'http://localhost:5174',
  },
  build: {
    target: 'esnext',
  },
})
```

\
**Step 3 — Jalankan remote (sudah mendukung dev mode langsung):**

```bash
npm run dev
```

> **Catatan:** Jangan mencampur `@originjs/vite-plugin-federation` dan `@module-federation/vite` dalam satu host React untuk `shared` singleton deps.

\
#### 1.1.c Membuat `mountAdapter`

**Remote React (`src/exposes/mountAdapter.jsx`):**

```jsx
import React from 'react'
import { createRoot } from 'react-dom/client'
import MyWidget from '../components/MyWidget'

const COMPONENTS = { MyWidget }

export function mount(container, name, initialProps = {}) {
  const Component = COMPONENTS[name]
  if (!container || !Component) throw new Error(`Invalid target: ${name}`)

  const root = createRoot(container)
  let destroyed = false

  const render = (props) => {
    if (destroyed) return
    // Bungkus dengan Provider internal jika dibutuhkan (mis. TooltipProvider)
    root.render(<Component {...props} />)
  }

  render(initialProps)

  return {
    update: (nextProps = {}) => render(nextProps),
    unmount: () => {
      destroyed = true
      root.unmount()
    },
  }
}

export default mount
```

\
**Remote Vue 3 (`src/exposes/mountAdapter.js`):**

```js
import { createApp, h, reactive } from 'vue'
import MyWidget from '../components/MyWidget.vue'

const COMPONENTS = { MyWidget }

export function mount(container, name, initialProps = {}) {
  const Component = COMPONENTS[name]
  if (!container || !Component) throw new Error(`Invalid target: ${name}`)

  const state = reactive({ ...initialProps })
  const app = createApp({ render: () => h(Component, state) })
  app.mount(container)

  return {
    update: (nextProps = {}) => Object.assign(state, nextProps),
    unmount: () => app.unmount(),
  }
}

export default mount
```

\
### 1.2 Setup Host

Untuk mengonsumsi remote lintas framework lewat `mountAdapter`, host tidak wajib memakai plugin MF. Cukup buat registry URL dan komponen wrapper.

\
**Step 1 — Buat registry URL (`src/config/remotes.js`):**

```js
export const REMOTES = {
  remoteVue: {
    url: import.meta.env.VITE_REMOTE_VUE || 'http://localhost:5176/assets/remoteEntry.js',
    type: 'module', // remote ESM (Vite)
  },
  remoteAngular12: {
    url: import.meta.env.VITE_REMOTE_NG12 || 'http://localhost:4204/remoteEntry.js',
    type: 'script',           // remote Webpack 5 global
    scope: 'remoteAngular12', // nama variabel di window
  },
}
```

\
**Step 2 — Buat komponen wrapper `<RemoteComponent />`:**

Di Host React (`src/components/RemoteComponent.jsx`):

```jsx
import React, { useEffect, useRef, useState } from 'react'
import { REMOTES } from '@/config/remotes'

const cache = new Map()

function loadScript(url, scope) {
  return new Promise((resolve, reject) => {
    if (window[scope]) return resolve(window[scope])
    const s = document.createElement('script')
    s.src = url
    s.async = true
    s.onload = () =>
      window[scope] ? resolve(window[scope]) : reject(new Error(`window.${scope} not found`))
    s.onerror = () => reject(new Error(`Failed to load ${url}`))
    document.head.appendChild(s)
  })
}

function loadAdapter(remoteKey) {
  const entry = REMOTES[remoteKey]
  if (!cache.has(entry.url)) {
    const p = (async () => {
      const container =
        entry.type === 'script'
          ? await loadScript(entry.url, entry.scope)
          : await import(/* @vite-ignore */ entry.url)

      if (container.init) await container.init({})
      const factory = await container.get('./mountAdapter')
      const mod = factory()
      return mod.mount || mod.default
    })().catch((err) => {
      cache.delete(entry.url)
      throw err
    })
    cache.set(entry.url, p)
  }
  return cache.get(entry.url)
}

export default function RemoteComponent({ remote, component, props = {} }) {
  const ref = useRef(null)
  const instanceRef = useRef(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let destroyed = false
    loadAdapter(remote)
      .then((mount) => {
        if (!destroyed && ref.current) {
          instanceRef.current = mount(ref.current, component, props)
        }
      })
      .catch((err) => !destroyed && setError(err.message))

    return () => {
      destroyed = true
      instanceRef.current?.unmount()
    }
  }, [remote, component])

  useEffect(() => {
    instanceRef.current?.update(props)
  }, [props])

  if (error) return <div>Gagal memuat {remote}/{component}: {error}</div>
  return <div ref={ref} />
}
```

\
Di Host Vue 3 (`src/components/RemoteComponent.vue`):

```html
<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { REMOTES } from '@/config/remotes'

const props = defineProps({
  remote: { type: String, required: true },
  component: { type: String, required: true },
  props: { type: Object, default: () => ({}) },
})

const containerRef = ref(null)
let instance = null
let destroyed = false

onMounted(async () => {
  const entry = REMOTES[props.remote]
  const container = await import(/* @vite-ignore */ entry.url)
  if (container.init) await container.init({})
  const factory = await container.get('./mountAdapter')
  const mod = factory()
  const mount = mod.mount || mod.default
  if (!destroyed && containerRef.value) {
    instance = mount(containerRef.value, props.component, props.props)
  }
})

watch(() => props.props, (next) => instance?.update(next), { deep: true })
onBeforeUnmount(() => { destroyed = true; instance?.unmount() })
</script>

<template>
  <div ref="containerRef" />
</template>
```

\
**Step 3 — Jika Host Vite memakai plugin MF (khusus sesama framework untuk `shared` singleton):**

```js
// A. @originjs/vite-plugin-federation
federation({
  name: 'hostApp',
  remotes: {
    remoteReact: 'https://remote.example.com/assets/remoteEntry.js',
  },
  shared: {
    react: { eager: true, singleton: true, requiredVersion: '^19.1.1' },
    'react-dom': { eager: true, singleton: true, requiredVersion: '^19.1.1' },
  },
})

// B. @module-federation/vite
federation({
  name: 'hostApp',
  remotes: {
    remoteReact: {
      type: 'module',
      name: 'remoteReact',
      entry: 'https://remote.example.com/assets/remoteEntry.js',
    },
  },
  shared: {
    react: { singleton: true, requiredVersion: '^19.1.1' },
    'react-dom': { singleton: true, requiredVersion: '^19.1.1' },
  },
})
```


---

## 2. Angular 12 (Webpack 5)

### 2.1 Setup Remote

**Step 1 — Install builder plugin (sesuai major version Angular 12):**

* Tanpa shared deps (untuk dikonsumsi React / Vue): `npm install -D ngx-build-plus@^12.0.0`
* Antar Angular (butuh `shareAll`): `npm install -D @angular-architects/module-federation@^12.0.0`

\
**Step 2 — Buat `webpack.config.js`:**

```js
const ModuleFederationPlugin = require('webpack/lib/container/ModuleFederationPlugin')

module.exports = {
  output: {
    uniqueName: 'remoteAngular12',
    publicPath: 'auto',
  },
  optimization: {
    runtimeChunk: false,
  },
  devServer: {
    headers: { 'Access-Control-Allow-Origin': '*' },
  },
  plugins: [
    new ModuleFederationPlugin({
      name: 'remoteAngular12',
      filename: 'remoteEntry.js',
      exposes: {
        './mountAdapter': './src/exposes/mountAdapter.ts',
      },
      shared: {},
    }),
  ],
}
```

\
**Step 3 — Ubah builder di `angular.json` & daftarkan `mountAdapter.ts` di `tsconfig.app.json`:**

```json
"build": {
  "builder": "ngx-build-plus:browser",
  "options": {
    "extraWebpackConfig": "webpack.config.js",
    "commonChunk": false
  }
},
"serve": {
  "builder": "ngx-build-plus:dev-server",
  "options": {
    "port": 4204,
    "extraWebpackConfig": "webpack.config.js",
    "publicHost": "http://localhost:4204"
  }
}
```

```json
// tsconfig.app.json
{
  "extends": "./tsconfig.json",
  "files": ["src/main.ts", "src/polyfills.ts", "src/exposes/mountAdapter.ts"]
}
```

\
**Step 4 — Pisahkan halaman ke shared module & buat wrapper `NgModule` dengan `ngDoBootstrap() {}`:**

Di Angular 12 biasa, `AppModule` otomatis mencari `<app-root>` di `index.html`. Untuk mode remote, buat wrapper `NgModule` dengan `ngDoBootstrap() {}` yang meng-import `FeaturePagesModule` eksisting agar tidak mengubah `AppModule` dan tidak error mencari `<app-root>`.

```ts
// src/app/feature-pages.module.ts
import { CommonModule } from '@angular/common'
import { NgModule } from '@angular/core'
import { ItemListComponent } from './pages/item-list.component'
import { ItemDetailComponent } from './pages/item-detail.component'

@NgModule({
  declarations: [ItemListComponent, ItemDetailComponent],
  imports: [CommonModule],
  exports: [ItemListComponent, ItemDetailComponent],
})
export class FeaturePagesModule {}
```

```ts
// src/exposes/remote-shell.component.ts (khusus jika expose router tanpa layout standalone)
import { Component } from '@angular/core'

@Component({
  selector: 'app-remote-shell',
  template: `<router-outlet></router-outlet>`,
})
export class RemoteShellComponent {}
```

```ts
// src/exposes/remote-entry.module.ts
import { APP_BASE_HREF } from '@angular/common'
import { NgModule } from '@angular/core'
import { BrowserModule } from '@angular/platform-browser'
import { RouterModule } from '@angular/router'
import { FEATURE_ROUTES } from '../app/app.routes'
import { FeaturePagesModule } from '../app/feature-pages.module'
import { RemoteShellComponent } from './remote-shell.component'
import { MyWidgetComponent } from '../app/components/my-widget.component'

@NgModule({
  declarations: [MyWidgetComponent, RemoteShellComponent],
  imports: [
    BrowserModule,
    FeaturePagesModule,
    // Opsional: hanya jika remote mengekspos router (RemoteRouter)
    RouterModule.forRoot(FEATURE_ROUTES, {
      initialNavigation: 'disabled', // jangan ambil alih URL host saat bootstrap
      onSameUrlNavigation: 'reload', // pastikan route tetap dirender saat remount
    }),
  ],
  // Wajib jika memakai RouterModule agar tidak error "No base href set" di host React
  providers: [{ provide: APP_BASE_HREF, useValue: '/' }],
})
export class RemoteEntryModule {
  ngDoBootstrap(): void {}
}
```

\
**Step 5 — Buat `src/exposes/mountAdapter.ts` (1 fungsi `mount` untuk komponen biasa maupun `RemoteRouter`):**

```ts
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
import { RemoteEntryModule } from './remote-entry.module'
import { RemoteShellComponent } from './remote-shell.component'
import { MyWidgetComponent } from '../app/components/my-widget.component'

const COMPONENTS: Record<string, any> = {
  MyWidget: MyWidgetComponent,
  RemoteRouter: RemoteShellComponent,
}

let modulePromise: Promise<NgModuleRef<RemoteEntryModule>> | null = null

async function getModule() {
  if (!(window as any).Zone) {
    // @ts-ignore zone.d.ts tidak punya export di TS 4.3
    await import('zone.js')
  }
  if (!modulePromise) {
    modulePromise = platformBrowserDynamic().bootstrapModule(RemoteEntryModule)
  }
  return modulePromise
}

export function mount(container: HTMLElement, name: string, initialProps: any = {}) {
  const Component = COMPONENTS[name]
  if (!Component) throw new Error(`Component "${name}" not found`)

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
      router = mod.injector.get(Router, null)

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
    .catch((err) => console.error('[mountAdapter] Mount error:', err))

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
```

\
**Cara panggil `RemoteRouter` di Host React (sinkronisasi URL 2 arah + deep link):**

```jsx
function AngularRemotePage() {
  const location = useLocation()
  const navigate = useNavigate()
  const subPath = location.pathname.replace(/^\/angular-page/, '') || '/'

  return (
    <RemoteComponent
      remote="remoteAngular12"
      component="RemoteRouter"
      props={{
        routePath: subPath,
        onNavigate: (nextPath) => {
          const target = nextPath === '/' ? '/angular-page' : `/angular-page${nextPath}`
          if (location.pathname !== target) navigate(target)
        },
      }}
    />
  )
}

// Di dalam <Routes>:
<Route path="/angular-page/*" element={<AngularRemotePage />} />
```

> **Catatan:** Saat melakukan navigasi internal di dalam komponen Angular (mis. `router.navigate`), tambahkan `{ skipLocationChange: true }` agar URL browser dikendalikan satu pintu oleh router host.

\
### 2.2 Setup Host

Tidak perlu plugin federation apa pun dan tidak perlu mengubah `webpack.config.js`.

\
**Step 1 — Atur `tsconfig.json`:**

```json
{
  "compilerOptions": {
    "target": "es2017",
    "module": "es2020",
    "removeComments": false
  }
}
```

\
**Step 2 — Buat `RemoteLoaderService` (`src/app/services/remote-loader.service.ts`):**

```ts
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
      const p = this.fetchAdapter(url).catch((err) => {
        this.cache.delete(url)
        throw err
      })
      this.cache.set(url, p)
    }
    return this.cache.get(url)!
  }

  private async fetchAdapter(url: string): Promise<MountFn> {
    const remote = await loadEsm(url)
    if (remote.init) await remote.init({})
    const factory = await remote.get('./mountAdapter')
    const mod = factory()
    return mod.mount || mod.default
  }
}
```

\
**Step 3 — Buat wrapper `<app-remote-component>` + bungkus callback dengan `NgZone.run()`:**

```ts
// src/app/components/remote-component.component.ts
import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ViewChild,
} from '@angular/core'
import { MountedRemote, RemoteLoaderService } from '../services/remote-loader.service'

@Component({
  selector: 'app-remote-component',
  template: `
    <div *ngIf="error">Gagal memuat {{ component }}: {{ error }}</div>
    <div #container></div>
  `,
})
export class RemoteComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() remoteUrl = ''
  @Input() component = ''
  @Input() props: Record<string, any> = {}

  @ViewChild('container', { static: true })
  containerRef!: ElementRef<HTMLDivElement>

  error: string | null = null
  private instance: MountedRemote | null = null
  private destroyed = false

  constructor(
    private loader: RemoteLoaderService,
    private ngZone: NgZone,
    private cdr: ChangeDetectorRef
  ) {}

  async ngAfterViewInit(): Promise<void> {
    try {
      const mount = await this.loader.load(this.remoteUrl)
      if (this.destroyed) return
      this.ngZone.runOutsideAngular(() => {
        this.instance = mount(
          this.containerRef.nativeElement,
          this.component,
          this.wrapWithZone(this.props)
        )
      })
    } catch (err: any) {
      this.error = err?.message || String(err)
      this.cdr.detectChanges()
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes.props && this.instance) {
      this.ngZone.runOutsideAngular(() => {
        this.instance?.update(this.wrapWithZone(this.props))
      })
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true
    this.instance?.unmount()
  }

  private wrapWithZone(rawProps: Record<string, any>): Record<string, any> {
    const res: Record<string, any> = {}
    for (const [key, val] of Object.entries(rawProps || {})) {
      res[key] =
        typeof val === 'function'
          ? (...args: any[]) => this.ngZone.run(() => val(...args))
          : val
    }
    return res
  }
}
```

> **Catatan:** Saat mengubah props di parent Angular 12, selalu buat referensi objek baru (`this.modalProps = { ...this.modalProps, open: true }`) agar `ngOnChanges` terpicu.


---

## Ringkasan Cepat

| Stack | Peran | Inti setup |
|----|----|----|
| React / Vue (Vite) | Remote | Pakai `@originjs/vite-plugin-federation` (`build && preview`) atau `@module-federation/vite` (support `dev`). Expose `./mountAdapter` + CORS aktif. |
| React / Vue (Vite) | Host | Pakai `remotes.js` + `<RemoteComponent />` (tanpa plugin MF untuk lintas framework). Plugin MF di host hanya wajib untuk sesama framework (`shared` singleton). |
| Angular 12 (Webpack 5) | Remote | Install `ngx-build-plus@^12.0.0`, tambah `webpack.config.js` (`runtimeChunk: false`, `publicPath: 'auto'`, CORS), wrapper `NgModule` (`ngDoBootstrap`), dan `mountAdapter.ts` (guard `zone.js`). |
| Angular 12 (Webpack 5) | Remote Router | Pisahkan halaman ke `FeaturePagesModule`, buat `RemoteShellComponent` (`<router-outlet>`), set `initialNavigation: 'disabled'` + `onSameUrlNavigation: 'reload'` + `APP_BASE_HREF`, dan sinkronkan `routePath`/`onNavigate`. |
| Angular 12 (Webpack 5) | Host | Tanpa plugin MF. Set `tsconfig` (`es2020`, `removeComments: false`), buat `RemoteLoaderService` (`webpackIgnore` + fallback `new Function`), dan bungkus callback dengan `NgZone.run()`. |

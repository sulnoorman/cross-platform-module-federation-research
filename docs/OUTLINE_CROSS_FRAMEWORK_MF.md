## 1. Pengantar

Secara default, Module Federation di proyek kita dipakai oleh sesama aplikasi React. Tapi `remoteEntry.js` hasil build Vite sebenarnya adalah file **JavaScript ES Module (ESM) standar** — jadi bisa juga dipakai oleh host non-React seperti **Vue 3**, **Angular 19**, maupun **Angular 12**.


Dokumen ini melengkapi panduan *Module Federation* sebelumnya dengan fokus pada integrasi **lintas framework** (*cross-framework*) serta catatan risikonya sebelum masuk ke proyek production.


### Istilah tambahan

| Istilah | Arti | Contoh |
|----|----|----|
| Native ESM | Format standar JS (`import()` / `export`) yang dijalankan langsung oleh browser | `import('https://foo.example.com/assets/remoteEntry.js')` |
| `mountAdapter` | Fungsi di sisi remote untuk me-mount komponen ke `<div>` milik host, lalu mengembalikan `{ update, unmount }` | `'./mountAdapter': './src/exposes/mountAdapter.jsx'` |
| Host wrapper | Komponen tipis di Vue/Angular yang menyambungkan lifecycle host ke `mountAdapter` | `<ReactRemoteWrapper />`, `<app-react-wrapper>` |
| Magic comment | Komentar agar bundler host tidak mencegat `import(url)` ke URL luar | `/* @vite-ignore */`, `/* webpackIgnore: true */` |
| `NgZone.run()` | Pembungkus callback di Angular agar klik dari React memicu update UI Angular | `this.ngZone.run(() => fn(...args))` |


### Konsep inti: `remoteEntry.js` bisa dipakai di mana saja

Vite hanya dipakai untuk **build** di sisi remote. Begitu `remoteEntry.js` jadi, browser sendiri yang memuatnya — host tidak wajib memakai Vite atau plugin Module Federation.

```text
Remote React (Vite build, target: 'esnext')
                  │
                  ▼
     remoteEntry.js (Native ESM)
       export { init, get }
                  │
   ┌──────────────┼──────────────┬──────────────┐
   ▼              ▼              ▼              ▼
Host React     Host Vue 3    Angular 19    Angular 12
(Vite MF)     (Vite / ESM)   (Native ESM)  (Native ESM)
```


### Kapan pakai Direct Expose vs `mountAdapter`?

| Skenario | Cara di Remote | Cara di Host |
|----|----|----|
| Sesama React (`React -> React`) | Expose komponen langsung (`./Button`) | Pakai `@originjs/vite-plugin-federation` + `shared` singleton |
| Lintas framework (`React -> Vue / Angular`) | Expose `./mountAdapter` | Pakai Native ESM `import()` + Host wrapper |

Jangan memakai `mountAdapter` untuk sesama React, karena `createRoot()` baru memutus React Context (`BrowserRouter`, `AuthContext`) dan berisiko memuat React dua kali.


---

## 2. Bagaimana React "nempel" di Vue / Angular?

Angular dan Vue tidak paham JSX, tapi mereka paham `<div>` biasa milik browser.


### Alur di browser

1. Saat `vite build`, semua JSX di remote sudah berubah jadi fungsi JavaScript biasa (`jsx(...)`). Browser tidak pernah melihat JSX.
2. Host (Vue/Angular) menyiapkan satu `<div>` kosong di halaman.
3. Host memanggil `mountReactComponent(div, 'DirectoryPickerModal', props)` dari `mountAdapter`.
4. Remote membawa `react` dan `react-dom` miliknya sendiri, lalu memanggil `createRoot(div).render(...)` — hasilnya adalah HTML biasa di dalam `<div>` tersebut.
5. `mountReactComponent` mengembalikan `{ update, unmount }` supaya host bisa mengubah props tanpa remount, dan membersihkan memori saat komponen ditutup.

```text
┌──────────────────────────────────────────────────────────┐
│ Host (Angular / Vue)                                     │
│  <div #container>  ← HTMLDivElement biasa                │
│    ┌──────────────────────────────────────────────────┐  │
│    │ Remote React (dikelola oleh createRoot)          │  │
│    │  • Render HTML biasa (<div>, <button>, <svg>)    │  │
│    │  • Bawa react, react-dom, & state sendiri        │  │
│    │  • Props masuk  : instance.update(nextProps)     │  │
│    │  • Event keluar : callback (handleSubmit, dll.)  │  │
│    └──────────────────────────────────────────────────┘  │
│  </div>                                                  │
└──────────────────────────────────────────────────────────┘
```


---

## 3. Cara menyiapkan Remote (`mountAdapter`)

Di sisi remote React, selain mengekspos komponen langsung untuk `host-react`, tambahkan satu file adapter untuk host non-React.


### Langkah 1 — Buat `src/exposes/mountAdapter.jsx`

```jsx
import React, { Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import { RemoteProvider } from '@/core/RemoteProvider'

// Pakai React.lazy agar host tidak ikut download komponen lain yang tidak dipakai
const REGISTRY = {
  DirectoryPickerModal: React.lazy(() => import('./DirectoryPickerModal')),
  DirectoryItemRow: React.lazy(() => import('./DirectoryItemRow')),
}

export function mountReactComponent(container, name, initialProps = {}) {
  const Component = REGISTRY[name]
  if (!container || !Component) throw new Error(`Invalid mount target: ${name}`)

  const root = createRoot(container)
  let isUnmounted = false

  const render = (props) => {
    if (isUnmounted) return
    root.render(
      <TooltipPrimitive.Provider>
        <RemoteProvider>
          <Suspense fallback={null}>
            <Component {...props} />
          </Suspense>
        </RemoteProvider>
      </TooltipPrimitive.Provider>
    )
  }

  render(initialProps)

  return {
    update: (nextProps = {}) => render(nextProps),
    unmount: () => {
      if (isUnmounted) return
      isUnmounted = true
      root.unmount()
    },
  }
}

export default mountReactComponent
```

Poin penting di file ini:

* `TooltipProvider` dan `RemoteProvider` wajib dibungkus di sini karena host non-React tidak punya React Context provider.
* `update(nextProps)` me-render ulang di `root` yang sama, jadi state internal modal tidak hilang saat prop `open` berubah.
* `unmount()` wajib dipanggil host saat destroy agar tidak terjadi *memory leak*.


### Langkah 2 — Daftarkan di `vite.config.js` remote

```js
federation({
  name: 'remoteReact',
  filename: 'remoteEntry.js',
  exposes: {
    './DirectoryPickerModal': './src/exposes/DirectoryPickerModal.jsx',
    './DirectoryItemRow': './src/exposes/DirectoryItemRow.jsx',
    './mountAdapter': './src/exposes/mountAdapter.jsx',
  },
  shared: {
    react: { eager: true, singleton: true, requiredVersion: '^19.1.1' },
    'react-dom': { eager: true, singleton: true, requiredVersion: '^19.1.1' },
    // ...radix & router lainnya
  },
})
```

Pastikan `eager: true` tetap aktif pada `shared` supaya remote punya fallback React sendiri saat host non-React memanggil `remote.init({})`.


---

## 4. Cara penggunaan di Host Non-React

### Perbandingan 4 host hasil riset

| Host | Runtime | Plugin MF | Cara load remote | Change detection |
|----|----|----|----|----|
| `host-react` (`:5173`) | Bun / Node 22 | Ya | `React.lazy(() => import(...))` | Native React |
| `host-vue` (`:5175`) | Bun / Node 22 | Opsional | Plugin MF atau `import(/* @vite-ignore */ url)` | Vue `ref` / `watch` |
| `host-angular-latest` (`:4201`) | Bun / Node 22 | Tidak | `import(/* @vite-ignore */ url)` | `NgZone.run()` + Signals |
| `host-angular-12` (`:4202`) | **Node 16** | Tidak | `import(/* webpackIgnore: true */ url)` | `NgZone.run()` + Zone.js |

\
### Langkah 1 — Buat loader service (contoh Angular 12 & 19)

Host Angular **tidak perlu** plugin Module Federation dan **tidak perlu** mengubah `webpack.config.js`. Cukup buat satu service untuk memuat `remoteEntry.js` lalu simpan hasilnya di cache.

```ts
// remote-react-loader.service.ts
async function loadRemoteEsm(url: string) {
  try {
    // Angular 19: pakai /* @vite-ignore */
    // Angular 12: pakai /* webpackIgnore: true */
    return await import(/* webpackIgnore: true */ url)
  } catch {
    // Fallback jika Webpack 5 tetap mencegat import()
    return new Function('u', 'return import(u)')(url)
  }
}

// Di dalam service (cache Promise agar 1x fetch saja):
const remote = await loadRemoteEsm('https://foo.example.com/assets/remoteEntry.js')
await remote.init({})
const factory = await remote.get('./mountAdapter')
const { mountReactComponent } = factory()
```

\
### Langkah 2 — Buat wrapper komponen di Host

Di Angular, bungkus semua callback props dengan `ngZone.run()` agar klik di React langsung memperbarui UI Angular. Di Vue 3, cukup gunakan `onMounted`, `watch(..., { deep: true })`, dan `onBeforeUnmount`.

```ts
// react-wrapper.component.ts (Angular)
async ngAfterViewInit() {
  const mount = await this.loader.loadMountAdapter()
  if (this.isDestroyed) return

  this.ngZone.runOutsideAngular(() => {
    this.instance = mount(
      this.containerRef.nativeElement,
      this.componentName,
      this.wrapCallbacksWithZone(this.props)
    )
  })
}

ngOnChanges(changes: SimpleChanges) {
  if (changes.props && this.instance) {
    this.instance.update(this.wrapCallbacksWithZone(this.props))
  }
}

ngOnDestroy() {
  this.isDestroyed = true
  this.instance?.unmount()
}
```


### Khusus Angular 12 (Webpack 5 + Node 16)

* Set `"module": "es2020"` dan `"removeComments": false` di `tsconfig.json` agar `import()` tidak diubah menjadi `require()` dan komentar `/* webpackIgnore: true */` tidak terhapus.
* Jalankan dengan `nvm use 16` dan jangan gabungkan `node_modules`-nya ke root workspace.
* Saat mengubah `[props]` di parent component, selalu buat objek baru (`this.modalProps = { ... }`) agar `ngOnChanges` terpicu.


---

## 5. Pola standar lintas framework (acuan ke depan)

Prinsip utamanya sederhana: **remote selalu menyediakan `./mountAdapter` dengan kontrak yang sama** (`mount(el, name, props) -> { update, unmount }`). Dengan begitu, host tidak perlu menginstal framework asing dan cukup punya satu wrapper generik.

| Remote (penyedia) | Host (pemakai) | Rekomendasi |
|----|----|----|
| React (Vite) | React (Vite) | Direct expose via plugin MF (`shared` singleton) |
| React (Vite) | Vue 3 / Angular 19 / Angular 12 | Pakai `./mountAdapter` + Native ESM |
| Vue 3 (Vite) | React / Angular 19 / Angular 12 | Pakai `./mountAdapter` (`createApp` + `reactive`) + Native ESM |
| Angular 19 (Zoneless) | React / Vue 3 | Pakai `@angular/elements` (Web Component) + Native Federation |
| Angular 12 (Legacy) | React / Vue 3 | **Tidak disarankan** (konflik `zone.js` global & format non-ESM). Jadikan Angular 12 sebagai host saja |


---

## 6. Risiko di proyek nyata (gap lab vs production)

Di lab semuanya berjalan mulus karena data masih mock dan halaman host sederhana. Saat masuk ke proyek kantor, ada 4 hal yang wajib diantisipasi:


### 1. Kebocoran CSS & konflik `z-index`

`mountAdapter` hanya mengisolasi JavaScript/React, **bukan CSS**. Tag `<style>` dari remote tetap masuk ke `<head>` global, dan Preflight Tailwind v4 (`:root`, `*`, `body`) masih bisa bocor ke Angular Material (`mat-table`, `mat-form-field`, `mat-icon`).

```text
<head> global (<style id="remote-react-styles">)
   │
   ├── Preflight & :root bocor keluar ──▶ Angular Material / Bootstrap
   └── styles.css host bocor masuk    ──▶ Komponen Remote React
```

| Masalah | Solusi |
|----|----|
| Preflight Tailwind merusak UI host | Matikan Preflight di build remote (`theme.css` + `utilities.css` saja), atau bungkus di **Shadow DOM** |
| Modal React (`z-50`) ketutup overlay Angular (`cdk-overlay`: `1000`) | Naikkan `z-index` overlay remote (misal `z-[1100]`) atau terima prop `zIndex` dari host |
| Duplikasi `id="remote-react-root"` saat render banyak baris | Ganti prefix `#remote-react-root` (ID) jadi class `.remote-react-root` + portal berbasis React `ref` |


### 2. Auth token & beda SSO (bloker utama)

Komponen remote kantor membaca token dari `sessionStorage` dan interceptor Axios-nya memanggil `window.location.reload()` saat `401` — di Angular ini akan me-reload paksa seluruh aplikasi host.

```text
           Host & Remote pakai SSO yang sama?
                           │
           ┌───────────────┴───────────────┐
           │ YA (cuma beda tempat simpan)  │ TIDAK (Token A != Token B)
           ▼                               ▼
  Kirim lewat props adapter:      Perlu keputusan tim Backend:
  auth: {                         1. BFF Proxy / Token Exchange (rekomendasi)
    getToken: () => ...,          2. Inject prop fetcher(query) dari host
    onUnauthorized: () => ...     3. Multi-issuer di API Gateway remote
  }
  (matikan hard-reload Axios)
```

Remote React **tidak pernah** meng-import service milik Angular/Vue. Host Angular yang menyuntikkan `AuthService`-nya sendiri lalu mengirim callback `getToken` & `onUnauthorized` lewat `[props]`.


### 3. CORS, CSP, & cache busting `remoteEntry.js`

Di production, server remote wajib mengizinkan origin host secara eksplisit (bukan `*` jika pakai credentials) dan mematikan cache khusus `remoteEntry.js`:

```nginx
location = /assets/remoteEntry.js {
    add_header 'Cache-Control' 'no-cache, no-store, must-revalidate' always;
    add_header 'Access-Control-Allow-Origin' 'https://host.company.tld' always;
}

location /assets/ {
    add_header 'Access-Control-Allow-Origin' 'https://host.company.tld' always;
    add_header 'Access-Control-Allow-Methods' 'GET, OPTIONS' always;
    add_header 'Access-Control-Allow-Headers' 'Origin, Content-Type, Authorization' always;
    if ($request_method = 'OPTIONS') { return 204; }
    try_files $uri =404;
}
```

Pastikan juga domain remote masuk whitelist CSP (`script-src`, `connect-src`, `style-src`) dan sama-sama memakai HTTPS.


### 4. Batasan Route-level Remote

Prioritaskan cross-framework untuk **komponen / modal / widget**. Route-level remote (`FeatureRoutes`) tidak disarankan di-mount langsung di Angular/Vue Router karena bentrok `window.history` (jika terpaksa, bungkus dengan `<MemoryRouter>` di dalam `mountAdapter`).


---

## 7. Troubleshooting

| Gejala | Penyebab umum | Solusi |
|----|----|----|
| `Critical dependency` / `Failed to resolve import` | Bundler mencegat `import(url)`, lupa magic comment, atau `tsconfig` masih `commonjs` | Set `module: "es2020"` + `removeComments: false`; pakai `/* @vite-ignore */` atau `/* webpackIgnore: true */` + fallback `new Function` |
| `Failed to fetch dynamically imported module` / CORS | Remote dijalankan via `vite dev` (bukan `build && preview`), atau CORS belum aktif | Jalankan `build && preview` dengan `cors: true` (dev) atau atur CORS Nginx (prod) |
| UI Angular membeku setelah klik tombol di React | Callback React berjalan di luar Angular Zone | Bungkus semua function props dengan `this.ngZone.run(...)` di wrapper Angular |
| `Tooltip must be used within TooltipProvider` | Komponen Radix di-mount tanpa `<TooltipProvider>` | Bungkus `<TooltipPrimitive.Provider>` + `<RemoteProvider>` di dalam `mountAdapter` |
| Modal tidak mau terbuka / *memory leak* | Mutasi props secara *in-place*, atau lupa `unmount()` | Buat referensi objek props baru agar `ngOnChanges` terpicu, dan panggil `unmount()` saat destroy |
| `ERR_OSSL_EVP_UNSUPPORTED` di Angular 12 | Terminal memakai Node 18/20/22 untuk Angular CLI 12 | Jalankan `nvm use 16` dan pisahkan folder `node_modules` dari root |


---

## 8. Checklist sebelum pilot ke proyek nyata

**Tim Remote (React / Vue)**

* [ ] Ekspos `./mountAdapter` dengan kontrak `{ update, unmount }` + `React.lazy()`.
* [ ] Bungkus provider internal (`TooltipProvider`, `RemoteProvider` anti double-wrapping).
* [ ] Ubah prefix CSS `#id` ke `.class` + portal berbasis `ref`, dan batasi Preflight Tailwind.
* [ ] Terima `auth: { getToken, onUnauthorized }` pada mode embedded & matikan hard-reload Axios.

**Tim Host (Angular / Vue)**

* [ ] Buat singleton Loader Service (dengan cache Promise & fallback UI saat remote mati).
* [ ] Buat wrapper reusable dengan `NgZone.run()` dan cleanup `unmount()`.
* [ ] Uji tampilan Angular Material (`mat-table`, `mat-dialog`, `mat-icon`, `z-index`) setelah remote dimuat.

**Tim Backend & DevOps**

* [ ] Sepakati pola Auth untuk aplikasi beda SSO (BFF Proxy / Token Exchange / `fetcher` / Multi-issuer).
* [ ] Atur CORS eksplisit + `Cache-Control: no-cache` khusus `remoteEntry.js` di Nginx.
* [ ] Pastikan HTTPS seragam dan domain remote masuk whitelist CSP host.

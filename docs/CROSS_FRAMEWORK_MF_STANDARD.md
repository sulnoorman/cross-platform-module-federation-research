# Standar Arsitektur & Panduan Implementasi: Cross-Framework Module Federation

> **Status:** Proposed Engineering Standard  
> **Ruang Lingkup:** Integrasi Micro-Frontend lintas framework (**React 19**, **Vue 3**, **Angular 19**, **Angular 12 Legacy**) berbasis Native ES Module (`remoteEntry.js`)  
> **Tujuan:** Menjadi acuan resmi tim Frontend, Backend, dan DevOps dalam membangun, mengekspos, dan mengonsumsi komponen remote secara aman lintas framework.

---

## Daftar Isi

1. [Ringkasan Eksekutif & Keputusan Arsitektur](#1-ringkasan-eksekutif--keputusan-arsitektur)
2. [Konsep Fundamental: `remoteEntry.js` adalah Native ESM](#2-konsep-fundamental-remoteentryjs-adalah-native-esm)
3. [Di Balik Layar: Compiled JS & Batas Wilayah DOM](#3-di-balik-layar-compiled-js--batas-wilayah-dom)
4. [Standar Kontrak Universal `./mountAdapter`](#4-standar-kontrak-universal-mountadapter)
5. [Panduan Implementasi di Sisi Host (4 Stack)](#5-panduan-implementasi-di-sisi-host-4-stack)
6. [Matriks Arah Integrasi Cross-Framework](#6-matriks-arah-integrasi-cross-framework)
7. [Production Reality Check (CSS, Auth/SSO, & Infrastruktur)](#7-production-reality-check-css-authsso--infrastruktur)
8. [Katalog Troubleshooting](#8-katalog-troubleshooting)
9. [Checklist Kesiapan & Strategi Pilot](#9-checklist-kesiapan--strategi-pilot)

---

## 1. Ringkasan Eksekutif & Keputusan Arsitektur

Berdasarkan hasil riset dan *Proof-of-Concept* pada 4 host (`host-react`, `host-vue`, `host-angular-latest`, `host-angular-12`), berikut **4 keputusan arsitektur utama** yang diusulkan sebagai standar pengembangan ke depan:

| Keputusan | Standar yang Ditetapkan | Alasan Teknis |
| --- | --- | --- |
| **1. Pola Sesama Framework** (`React → React`) | Ekspos komponen langsung via `@originjs/vite-plugin-federation` dengan `shared` singleton. | 1 instance React, 1 React tree, berbagi `BrowserRouter` & Context tanpa overhead. |
| **2. Pola Lintas Framework** (`React ↔ Vue ↔ Angular`) | **Sisi Remote wajib menyediakan `./mountAdapter`** (atau Web Component untuk Angular) dengan kontrak `{ update, unmount }`. | Host tetap bersih (zero dependency framework asing), isolasi versi mandiri, dan host cukup punya 1 wrapper generik. |
| **3. Mekanisme Load di Host Non-React** | Gunakan **Native Browser Dynamic ESM `import()`** (tanpa plugin MF tambahan di host Angular/Vue). | `remoteEntry.js` keluaran Vite sudah standar ESM; menghilangkan ketergantungan plugin & konflik versi bundler. |
| **4. Batasan Cakupan Cross-Framework** | Prioritaskan untuk **Component / Modal / Widget-level**. Hindari *Route-level Remote* tanpa `<MemoryRouter>`. | Mencegah bentrok sinkronisasi URL & `window.history` antara router host dan remote. |

---

## 2. Konsep Fundamental: `remoteEntry.js` adalah Native ESM

Salah satu miskonsepsi umum adalah anggapan bahwa remote yang di-build menggunakan **Vite** hanya bisa dikonsumsi oleh host yang juga memakai **Vite**. Faktanya, dengan `build.target: 'esnext'`, `@originjs/vite-plugin-federation` menghasilkan file **`remoteEntry.js` berformat JavaScript ES Module (ESM) standar browser**.

```mermaid
flowchart LR
    subgraph Producer["PRODUCER (Remote Build)"]
        V["Vite + @originjs/vite-plugin-federation<br/>build.target: 'esnext'"] --> RE["remoteEntry.js<br/>(Standard Browser ESM)<br/>export { init, get }"]
    end

    RE -->|"Plugin MF (shared singleton)"| HR["Host React (Vite)<br/>Direct JSX + Shared Context"]
    RE -->|"Plugin MF / Native ESM"| HV["Host Vue 3 (Vite)<br/>mountAdapter"]
    RE -->|"Native ESM (/* @vite-ignore */)"| HA19["Host Angular 19 (esbuild)<br/>Tanpa Plugin MF"]
    RE -->|"Native ESM (/* webpackIgnore: true */)"| HA12["Host Angular 12 (Webpack 5)<br/>Tanpa Plugin MF (Node 16)"]
    RE -->|"Native <script type='module'>"| HTML["Plain HTML / Blade / PHP<br/>Tanpa Bundler"]
```

> **Prinsip Kunci:** Vite hanya berperan saat **membangun (build)** `remoteEntry.js` di sisi remote. Begitu file ESM tersebut tersedia lewat HTTP/HTTPS (dengan header CORS yang benar), **browser** yang mengeksekusinya secara langsung — sehingga host dengan bundler apa pun bisa mengonsumsinya.

---

## 3. Di Balik Layar: Compiled JS & Batas Wilayah DOM

Mengapa komponen React yang ditulis dalam JSX bisa menempel dan berjalan di dalam halaman Angular atau Vue?

### 3.1 Compile-Time: Browser Tidak Pernah Melihat JSX
Saat `vite build` dijalankan pada remote React, `@vitejs/plugin-react` mengompilasi seluruh JSX menjadi panggilan fungsi JavaScript murni (`jsx(...)` dari `react/jsx-runtime`):

```js
// Yang kita tulis di mountAdapter.jsx:
root.render(<TooltipProvider><RemoteProvider><Component {...props} /></RemoteProvider></TooltipProvider>)

// Yang benar-benar di-download oleh browser (dist/assets/MountAdapter-*.js):
root.render(
  import_jsx_runtime.jsx(TooltipPrimitive.Provider, {
    children: import_jsx_runtime.jsx(RemoteProvider, {
      children: import_jsx_runtime.jsx(Component, { ...props })
    })
  })
)
```

Fungsi `jsx(...)` hanyalah fungsi JS biasa yang mengembalikan *plain JS object* (Virtual DOM), lalu `react-dom/client` (yang ikut ter-download dari server remote) menerjemahkannya menjadi DOM API asli browser (`document.createElement`, `appendChild`, `addEventListener`).

### 3.2 Runtime: Analogi "Mal & Tenant"
Di browser, Angular, Vue, dan React ujung-ujungnya memanipulasi objek universal yang sama: **`HTMLDivElement` (`<div>`)**.

```mermaid
flowchart TD
    subgraph HostDOM["Wilayah Host (Angular / Vue — 'Pemilik Mal')"]
        AR["&lt;app-root&gt; / &lt;div id='app'&gt;"] --> WR["Wrapper Component<br/>(&lt;app-react-wrapper&gt; / &lt;ReactRemoteWrapper&gt;)"]
        WR --> DIV["&lt;div #container&gt;<br/>('Kios Kosong' — HTMLDivElement biasa)"]
        subgraph RemoteDOM["Wilayah Remote React ('Tenant' — createRoot)"]
            DIV --> RR["&lt;div class='remote-react-root'&gt;"]
            RR --> HTML["HTML Biasa (&lt;div&gt;, &lt;button&gt;, &lt;svg&gt;)<br/>+ State Internal (Zustand / useState)<br/>+ Runtime react &amp; react-dom milik Remote"]
        end
    end
```

---

## 4. Standar Kontrak Universal `./mountAdapter`

Komponen React yang di-expose secara langsung (`export default DirectoryPickerModal`) hanyalah **blueprint Virtual DOM** — Angular/Vue tidak memiliki `createRoot` untuk me-render-nya. Karena itu, **setiap remote yang akan dikonsumsi lintas framework wajib mengekspos `./mountAdapter`**.

### 4.1 Kontrak Antarmuka Standar (Berlaku untuk Semua Framework Remote)

```ts
export interface MountedRemoteInstance {
  /** Memperbarui props tanpa melakukan remount (menjaga state internal komponen) */
  update(nextProps: Record<string, unknown>): void
  /** Menghancurkan root & membersihkan seluruh event listener / portal */
  unmount(): void
}

export type MountAdapterFn = (
  container: HTMLElement,
  componentName: string,
  initialProps?: Record<string, unknown>
) => MountedRemoteInstance
```

### 4.2 Visualisasi Pola Universal Multi-Framework

Dengan 1 kontrak seragam di atas, host mana pun cukup memiliki **1 komponen wrapper generik** dan tidak perlu tahu framework apa yang berjalan di dalam remote:

```mermaid
flowchart LR
    subgraph Remotes["Remote Apps (Masing-Masing Membawa Runtime Sendiri)"]
        RR["Remote React<br/>mount() → createRoot()"]
        RV["Remote Vue 3<br/>mount() → createApp() + reactive()"]
        RA["Remote Angular 19<br/>mount() → createApplication() / Web Component"]
    end

    C["Kontrak Standar ./mountAdapter<br/>mount(el, name, props) → { update, unmount }"]

    RR --> C
    RV --> C
    RA --> C

    C --> H1["Host React<br/>&lt;UniversalRemoteWrapper /&gt;"]
    C --> H2["Host Vue 3<br/>&lt;ReactRemoteWrapper /&gt;"]
    C --> H3["Host Angular 12 / 19<br/>&lt;app-react-wrapper&gt;"]
```

### 4.3 Contoh Implementasi `mountAdapter.jsx` (Remote React — Rekomendasi Production)

```jsx
import React, { Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import { RemoteProvider } from '@/core/RemoteProvider'

// Gunakan React.lazy agar host yang hanya memakai 1 komponen tidak ikut download bundle komponen lain
const COMPONENT_REGISTRY = {
  DirectoryPickerModal: React.lazy(() => import('./DirectoryPickerModal')),
  DirectoryItemRow: React.lazy(() => import('./DirectoryItemRow')),
}

export function mountReactComponent(container, componentName, initialProps = {}) {
  if (!container) throw new Error('[mountAdapter] Target container is required.')
  const Component = COMPONENT_REGISTRY[componentName]
  if (!Component) throw new Error(`[mountAdapter] Unknown component: ${componentName}`)

  const root = createRoot(container)
  let currentProps = { ...initialProps }
  let isUnmounted = false

  const render = (propsToRender) => {
    if (isUnmounted) return
    root.render(
      <TooltipPrimitive.Provider>
        <RemoteProvider>
          <Suspense fallback={null}>
            <Component {...propsToRender} />
          </Suspense>
        </RemoteProvider>
      </TooltipPrimitive.Provider>
    )
  }

  render(currentProps) // Mount awal

  // Kembalikan "remote control" lewat closure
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

export default mountReactComponent
```

### 4.4 Alur Interaksi Dua Arah (Sequence Diagram)

```mermaid
sequenceDiagram
    participant Host as Host App (Vue / Angular)
    participant Loader as Remote Loader (Cache)
    participant Adapter as Remote ./mountAdapter
    participant React as React Component

    Host->>Loader: loadMountAdapter()
    Loader->>Adapter: import(remoteEntry.js) → init({}) → get('./mountAdapter')
    Adapter-->>Loader: mountReactComponent (cached)
    Loader-->>Host: mountReactComponent

    Host->>Adapter: mountReactComponent(divEl, 'DirectoryPickerModal', props)
    Adapter->>React: createRoot(divEl).render(<Comp {...props} />)
    Adapter-->>Host: return { update, unmount }

    Note over Host,React: User klik "Pilih Anggota" di Host (open: true)
    Host->>Adapter: instance.update({ ...props, open: true })
    Adapter->>React: root.render(<Comp open={true} />)

    Note over Host,React: User klik "Simpan" di dalam Modal React
    React->>Host: handleSubmit(selectedItems) [dibungkus NgZone.run() di Angular]
    Host->>Host: Update State / Signal / Vue ref → Re-render UI Host

    Note over Host,React: User pindah halaman / komponen dihapus
    Host->>Adapter: instance.unmount()
    Adapter->>React: root.unmount() (cleanup DOM & listeners)
```

---

## 5. Panduan Implementasi di Sisi Host (4 Stack)

### 5.1 Ringkasan Teknis Per Host

| Aspek | Host React (`:5173`) | Host Vue 3 (`:5175`) | Host Angular 19 (`:4201`) | Host Angular 12 (`:4202`) |
| --- | --- | --- | --- | --- |
| **Runtime / Node** | Bun / Node 22 | Bun / Node 22 | Bun / Node 22 | **Node 16** (`nvm use 16`) |
| **Bundler** | `rolldown-vite` | `rolldown-vite` | `@angular/build:application` | `@angular-devkit/build-angular` (Webpack 5) |
| **Plugin MF di Host** | **Wajib** (`shared` singleton) | Opsional (bisa native ESM) | **Tidak perlu** | **Tidak perlu** |
| **Magic Comment Import** | Ditangani plugin MF | `/* @vite-ignore */` (jika tanpa plugin) | `/* @vite-ignore */` | `/* webpackIgnore: true */` + fallback `new Function` |
| **Syarat `tsconfig`** | JS / ESM | JS / ESM | `"module": "ES2022"` | `"module": "es2020"` & `"removeComments": false` |
| **Change Detection** | Native React | Vue Proxy (`ref`/`watch`) | `NgZone.run()` + Signals | `NgZone.run()` + Zone.js + immutable props |

### 5.2 Kunci Implementasi di Host Angular 12 (Legacy Webpack 5)

1. **Isolasi Folder (Tanpa Root Workspaces Hoisting):** Folder Angular 12 harus memiliki `package.json` dan `node_modules` sendiri agar tidak bentrok antara Node 16 dan Node 22/Bun.
2. **Native ESM Loader dengan Fallback (`RemoteReactLoaderService`):**
   ```ts
   async function importRemoteEsm(url: string): Promise<FederationRemoteContainer> {
     try {
       return (await import(/* webpackIgnore: true */ url)) as unknown as FederationRemoteContainer
     } catch {
       // Jaring pengaman jika Webpack 5 / optimizer tetap mencegat import()
       const nativeImport = new Function('u', 'return import(u)') as (u: string) => Promise<FederationRemoteContainer>
       return nativeImport(url)
     }
   }
   ```
3. **Zone.js Bridge (`ReactWrapperComponent`):**
   - Jalankan `mountReactComponent(...)` dan `instance.update(...)` di dalam `this.ngZone.runOutsideAngular(...)` agar interaksi internal React (hover, scroll, typing) tidak memicu siklus change detection Angular yang boros.
   - Bungkus seluruh function prop dengan `this.ngZone.run(() => fn(...args))` agar klik tombol **Simpan/Hapus** di React langsung memperbarui UI Angular.
   - Selalu buat referensi objek props baru saat state berubah (`this.modalProps = { ... }`) agar `ngOnChanges` terpicu, dan cache referensi `props` per baris list (`rowPropsCache`) agar tidak re-render berlebihan.

---

## 6. Matriks Arah Integrasi Cross-Framework

| Remote (Producer) | Host (Consumer) | Kelayakan | Pola yang Direkomendasikan |
| --- | --- | --- | --- |
| **React 19 (Vite)** | **React 19 (Vite)** | ✅ Sangat Optimal | Direct expose via plugin MF (`shared` singleton, 1 React tree). |
| **React 19 (Vite)** | **Vue 3 / Angular 19 / Angular 12** | ✅ Sangat Layak | `./mountAdapter` + Native ESM `import()` (terbukti di lab). |
| **Vue 3 (Vite)** | **React 19 / Angular 19 / Angular 12** | ✅ Sangat Layak | `./mountAdapter` dengan `createApp()` + `reactive(props)` + Native ESM. |
| **Angular 19 (Zoneless)** | **React 19 / Vue 3** | 🟡 Layak | `@angular/elements` (Web Component) + `@angular-architects/native-federation` (mode Zoneless agar bebas `zone.js` global). |
| **Angular 12 (Legacy)** | **React 19 / Vue 3** | 🔴 Tidak Direkomendasikan | Butuh `ngx-build-plus`, format output default non-ESM (`window.*`), dan konflik `zone.js` global (`Zone already loaded`). **Jadikan Angular 12 sebagai Host konsumen saja.** |

---

## 7. Production Reality Check (CSS, Auth/SSO, & Infrastruktur)

Kelancaran di `localhost` tidak otomatis menjamin keamanan di *production*. Berikut **5 gap utama** yang wajib ditangani sebelum naik ke staging/production.

### 7.1 Kebocoran CSS 2 Arah, `z-index`, & Duplikasi DOM `id`

> **Penting:** `mountAdapter` hanya mengisolasi **JS/React tree (`createRoot`)**, **BUKAN mengisolasi CSS!**

```mermaid
flowchart LR
    H["&lt;head&gt; Global<br/>&lt;style id='remote-react-styles'&gt;"] -->|"Bocor Keluar<br/>(:root, *, body, Preflight)"| HOST["Host Angular Material / Bootstrap<br/>(mat-table, mat-form-field, mat-icon tergeser)"]
    HOST -->|"Bocor Masuk<br/>(styles.css global: button, input, h1)"| REM["Komponen Remote React<br/>(#remote-react-root)"]
```

- **Kebocoran Preflight Tailwind v4:** `postcss-prefix-selector` mengecualikan `:root`, `html`, `body`, `*`, `::before`, `::after`, sehingga reset Tailwind tetap bocor ke host.
  - *Mitigasi ringan:* Matikan Preflight di build remote (`@import "tailwindcss/theme.css"` + `@import "tailwindcss/utilities.css"` saja) dan beri namespace pada CSS variables (`--mf-primary`).
  - *Mitigasi isolasi 100%:* Mount React di dalam **Shadow DOM** (dengan `<style>` dan Radix Portal diarahkan ke `shadowRoot`).
- **Konflik `z-index`:** `.cdk-overlay-container` Angular Material memakai `z-index: 1000`, sedangkan modal Tailwind default memakai `z-50` (`50`) → modal React akan tertutup di belakang dialog Angular! Standarkan overlay remote ke `z-[1100]` atau terima prop `zIndex`.
- **Duplikasi DOM `id`:** Meski *nested double-wrapping* sudah dicegah via `RemoteProviderContext`, merender beberapa instance paralel (mis. 5x `DirectoryItemRow`) tetap membuat 5 `id="remote-react-root"` duplikat sehingga `getPortalContainer()` (`document.getElementById`) selalu menaruh portal di instance pertama. **Solusi:** ubah prefix dari `#remote-react-root` (ID) menjadi class `.remote-react-root` dan gunakan portal container berbasis React `ref` per-instance.

### 7.2 Tantangan Terbesar: Auth Token & Beda SSO

Komponen remote yang melakukan HTTP request sendiri (mis. modal pemilih direktori) umumnya membaca `sessionStorage.getItem('token')` dan punya Axios interceptor yang memanggil `window.location.reload()` / `window.location.replace()` saat `401`. Di host Angular/Vue, hal ini akan **me-reload paksa seluruh aplikasi host**.

```mermaid
flowchart TD
    Q{"Apakah Host &amp; Remote<br/>memakai SSO / Issuer JWT<br/>yang SAMA?"}
    Q -->|"YA (Hanya beda tempat simpan token)"| A["KASUS A: Selesai di mountAdapter<br/>Host kirim auth: { getToken, onUnauthorized }<br/>Remote baca via in-memory config<br/>(Matikan window.location.reload di mode embedded)"]
    Q -->|"TIDAK (Token A ≠ Token B)"| B["KASUS B: Masalah Arsitektur Backend/Integrasi"]
    B --> O1["Opsi 1 (Rekomendasi): BFF Proxy / Token Exchange<br/>Backend Host menukar Token A → Token B<br/>Remote arahkan apiBaseUrl ke BFF Host"]
    B --> O2["Opsi 2 (Decoupled): Inject prop fetcher(query)<br/>Modal memanggil fungsi fetch milik Host<br/>alih-alih Axios internalnya"]
    B --> O3["Opsi 3: Multi-Issuer di API Gateway<br/>Backend Remote menerima JWKS SSO A &amp; SSO B"]
```

> **Catatan Pemisahan Tanggung Jawab:** Remote React **tidak pernah** meng-import service Angular/Vue. Host Angular yang menyuntikkan `AuthService` lewat Angular DI lalu mengirim callback generik `auth: { getToken: () => this.authService.getAccessToken(), onUnauthorized: () => this.authService.logout() }` melalui `[props]`.

### 7.3 CORS Production & Cache Busting `remoteEntry.js` (Nginx)

File `remoteEntry.js` tidak memiliki content hash. Jika ter-cache oleh browser/CDN setelah remote di-deploy ulang, host akan meminta hash chunk lama dan gagal dengan **HTTP 404**.

```nginx
# 1. WAJIB no-cache khusus manifest remoteEntry.js
location = /assets/remoteEntry.js {
    add_header 'Cache-Control' 'no-cache, no-store, must-revalidate' always;
    add_header 'Pragma' 'no-cache' always;
    add_header 'Expires' '0' always;
    add_header 'Access-Control-Allow-Origin' 'https://host.company.tld' always;
}

# 2. Chunk JS/CSS ber-hash boleh di-cache lama + wajib CORS & preflight OPTIONS
location /assets/ {
    add_header 'Access-Control-Allow-Origin' 'https://host.company.tld' always;
    add_header 'Access-Control-Allow-Methods' 'GET, OPTIONS' always;
    add_header 'Access-Control-Allow-Headers' 'Origin, Content-Type, Accept, Authorization' always;
    if ($request_method = 'OPTIONS') { return 204; }
    try_files $uri =404;
}
```

### 7.4 CSP, HTTPS Mixed Content, Nested Remote, & Route-Level Remote
- **CSP & HTTPS:** Whitelist domain remote pada `script-src`, `connect-src`, dan `style-src`. Host HTTPS tidak dapat memuat remote HTTP (*mixed content*).
- **Nested Remote:** Jika Remote A memanggil Remote B di dalamnya, pastikan konfigurasi `shared` React tetap konsisten agar tidak tercipta 2 instance React di memori (*Invalid Hook Call*).
- **Route-Level Remote (`FeatureRoutes`):** Tidak direkomendasikan di-mount langsung di Angular/Vue Router. Jika terpaksa multi-halaman, bungkus dengan `<MemoryRouter>` di dalam `mountAdapter`.

---

## 8. Katalog Troubleshooting

| # | Error / Gejala | Akar Penyebab | Solusi |
| --- | --- | --- | --- |
| 1 | `Critical dependency` / `Failed to resolve import "http://..."` | Bundler mencegat `import(url)`, lupa magic comment, atau `tsconfig` masih `commonjs`. | Set `module: "es2020"` + `removeComments: false`. Gunakan `/* @vite-ignore */` (Vite/NG19) atau `/* webpackIgnore: true */` + fallback `new Function` (NG12). |
| 2 | `TypeError: Failed to fetch dynamically imported module` / CORS | Remote belum di-build (`vite dev` bukan `vite preview`), port mati, atau CORS belum aktif. | Jalankan `vite build && vite preview` dengan `cors: true` (dev) atau atur CORS Nginx (prod). |
| 3 | UI Angular membeku setelah klik tombol di dalam React | Callback React berjalan *outside NgZone* sehingga Zone.js tidak mendeteksi perubahan state. | Bungkus semua function props dengan `this.ngZone.run(...)` di `<app-react-wrapper>`. |
| 4 | `Error: Tooltip must be used within TooltipProvider` | Komponen Radix di-mount tanpa ancestor `<TooltipProvider>`. | Bungkus `<TooltipPrimitive.Provider>` + `<RemoteProvider>` di dalam `mountAdapter`. |
| 5 | Modal tidak terbuka saat state berubah / Memory leak | Mutasi objek props secara *in-place* (tidak memicu `ngOnChanges`), atau lupa `unmount()`. | Buat objek props baru setiap update, panggil `instance.update()`, dan wajib panggil `instance.unmount()` di `ngOnDestroy` / `onBeforeUnmount`. |
| 6 | `ERR_OSSL_EVP_UNSUPPORTED` di Angular 12 | Terminal menjalankan Node 18/20/22 (OpenSSL 3) untuk Angular CLI 12 + Webpack 5. | Jalankan `nvm use 16` sebelum `npm install` / `ng serve` dan pisahkan folder tanpa hoisting. |

---

## 9. Checklist Kesiapan & Strategi Pilot

### Checklist Sebelum Naik ke Staging / Production

**Tim Remote (React / Vue)**
- [ ] Ekspos `./mountAdapter` dengan kontrak `{ update(nextProps), unmount() }` dan `React.lazy()` untuk komponen berat.
- [ ] Pastikan seluruh provider internal (`TooltipProvider`, `RemoteProvider` anti double-wrapping) terpasang di adapter.
- [ ] Migrasi scoping CSS dari `#id` ke `.class` + portal berbasis `ref` per-instance, serta batasi Preflight Tailwind.
- [ ] Sediakan mode *embedded* pada HTTP client: terima `auth: { getToken, onUnauthorized }` dan matikan hard-reload `window.location.*`.

**Tim Host (Angular / Vue / React)**
- [ ] Implementasikan singleton Loader Service (cache Promise + reset cache saat gagal) dengan fallback UI jika remote down.
- [ ] Implementasikan wrapper reusable (`ngAfterViewInit`/`onMounted`, `ngOnChanges`/`watch`, `ngOnDestroy`/`onBeforeUnmount`) + `NgZone.run()` di Angular.
- [ ] Verifikasi `tsconfig.json` (`module: "es2020"`, `removeComments: false`) dan isolasi Node 16 untuk Angular 12.
- [ ] Lakukan uji regresi visual pada halaman Angular Material kompleks (`mat-table`, `mat-dialog`, `mat-form-field`, `mat-icon`, `z-index`).

**Tim Backend & DevOps / Infra**
- [ ] Sepakati pola integrasi Auth untuk aplikasi beda SSO (**BFF Proxy / Token Exchange**, **Inject `fetcher`**, atau **Multi-Issuer Gateway**).
- [ ] Konfigurasi header CORS eksplisit + preflight `OPTIONS` di Nginx/CDN remote.
- [ ] Set `Cache-Control: no-cache, no-store, must-revalidate` khusus untuk `assets/remoteEntry.js`.
- [ ] Pastikan HTTPS seragam dan whitelist domain remote di header CSP host.

### Rekomendasi Strategi Rollout
1. **Tahap 1 (Kesepakatan Auth/SSO):** Selesaikan keputusan teknis antara tim Frontend & Backend untuk skenario beda SSO terlebih dahulu.
2. **Tahap 2 (Pilot 1 Komponen Nyata):** Pilih 1 komponen UI paling bernilai (mis. 1 modal/picker) dan pasang pada 1 halaman staging Angular 12 yang sudah menggunakan Angular Material & auth asli.
3. **Tahap 3 (Audit & Standarisasi):** Validasi kebocoran CSS, `z-index`, performa bundle, dan cache busting di staging — baru jadikan template resmi untuk modul lainnya.

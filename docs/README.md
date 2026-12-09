# Riset Module Federation Cross-Framework (React Remote → React, Vue 3, Angular 19, Angular 12)

Dokumentasi teknis hasil eksperimen laboratorium (*lab*) untuk mengonsumsi komponen remote **React 19 + Rolldown-Vite + `@originjs/vite-plugin-federation`** dari host non-React modern maupun legacy.

---

## Ringkasan Hasil Riset

1. **Komponen React mentah tidak bisa langsung di-render di Angular/Vue.** Remote perlu mengekspos **imperative mount adapter** (`./mountAdapter`) yang membungkus `createRoot`, `<TooltipProvider>`, dan `<RemoteProvider>`, serta mengembalikan kontrak `{ update(nextProps), unmount() }`.
2. **Host Angular (baik Angular 19 esbuild maupun Angular 12 Webpack 5) tidak memerlukan plugin Module Federation tambahan.** Karena `@originjs/vite-plugin-federation` menghasilkan `remoteEntry.js` berformat **native ESM**, host Angular cukup memuatnya via dynamic `import()` browser (`/* @vite-ignore */` di Angular 19, `/* webpackIgnore: true */` / `new Function` di Angular 12), memanggil `await remote.init({})`, lalu `await remote.get('./mountAdapter')`.
3. **Sinkronisasi state lintas framework berjalan mulus** apabila:
   - Host Vue memantau perubahan props via `watch(..., { deep: true })` → `instance.update(nextProps)`.
   - Host Angular membungkus seluruh callback props dengan `NgZone.run(...)` agar interaksi klik di React memicu change detection Angular.
4. **Kelancaran di localhost tidak otomatis aman di production.** Terdapat gap nyata terkait **CORS Nginx/CDN**, **CSP & HTTPS**, **Cache Busting `remoteEntry.js`**, **konflik Auth/`sessionStorage`/Axios Interceptor**, **kebocoran Tailwind v4 Preflight & duplikasi DOM `id`**, serta **Nested/Route-level Remote** (lihat [PRODUCTION_RISKS.md](./PRODUCTION_RISKS.md)).

---

## Perbandingan 4 Host

| Aspek | `host-react` (Port `5173`) | `host-vue` (Port `5175`) | `host-angular-latest` (Port `4201`) | `host-angular-12` (Port `4202`) |
| --- | --- | --- | --- | --- |
| **Framework & Runtime** | React 19 + Bun / Node 22 | Vue 3.5 + Bun / Node 22 | Angular 19 (Standalone) + Bun / Node 22 | Angular 12.2 (`NgModule`) + **Node 16** |
| **Bundler** | `rolldown-vite@7.1.14` | `rolldown-vite@7.1.14` | `@angular/build:application` (esbuild) | `@angular-devkit/build-angular:browser` (Webpack 5) |
| **Plugin MF di Host** | `@originjs/vite-plugin-federation` | `@originjs/vite-plugin-federation` | **Tidak perlu** (native ESM) | **Tidak perlu** (native ESM) |
| **Cara Load Remote** | `React.lazy(() => import('remoteReact/...'))` | `await import('remoteReact/mountAdapter')` | `import(/* @vite-ignore */ url)` + `remote.init({})` | `import(/* webpackIgnore: true */ url)` + fallback `new Function` |
| **Lifecycle Bridge** | Langsung JSX (`Suspense` + `ErrorBoundary`) | `onMounted` / `watch` / `onBeforeUnmount` | `ngAfterViewInit` / `ngOnChanges` / `ngOnDestroy` | `ngAfterViewInit` / `ngOnChanges` / `ngOnDestroy` |
| **Change Detection** | Native React state | Vue `ref` / `computed` (reaktif otomatis) | `NgZone.run()` + Angular Signals | `NgZone.run()` + Zone.js + `rowPropsCache` |
| **Routing Remote (`FeatureRoutes`)** | Didukung (shared `BrowserRouter`) | Tidak direkomendasikan langsung | Tidak direkomendasikan langsung | Tidak direkomendasikan langsung |
| **Risiko Styling** | Rendah (sesama Tailwind v4) | Sedang (Tailwind v4 preflight sama, token `:root` bisa bentrok) | Sedang–Tinggi (Vanilla CSS bisa terpengaruh preflight) | **Tinggi** (Vanilla CSS + Angular Material `mat-icon` / `mat-*`) |

---

## Diagram Alur Eksekusi

```mermaid
flowchart LR
    R["remote-react (Port 5174)<br/>remoteEntry.js (ESM)"] -->|"1. Dynamic ESM import()"| L["Host Loader<br/>(Vite MF / Native ESM)"]
    L -->|"2. remote.init({})<br/>remote.get('./mountAdapter')"| A["mountAdapter.jsx<br/>createRoot + TooltipProvider + RemoteProvider"]
    A -->|"3. Mount ke DOM container"| C["React Component<br/>(DirectoryPickerModal / DirectoryItemRow)"]
    H["Host State<br/>(Vue ref / Angular Signal / Zone.js)"] -->|"4. Props berubah → instance.update(nextProps)"| A
    C -->|"5. Klik/Submit → Callback (dibungkus NgZone.run di Angular)"| H
    H -->|"6. Destroy → instance.unmount()"| A
```

---

## Real-World Gotcha: Double-Wrapping & Duplikasi `id="#remote-react-root"`

Selama audit DOM di Fase 2–3, ditemukan 2 masalah terkait `<div id="remote-react-root">`:

1. **Nested Double-Wrapping (Sudah Diperbaiki di Lab):**
   - `mountAdapter.jsx` membungkus komponen dengan `<RemoteProvider>`, sementara `DirectoryItemRow` dan `DirectoryPickerModal` juga membungkus dirinya sendiri dengan `<RemoteProvider>` (agar tetap bekerja jika di-import langsung di `host-react`). Akibatnya, `<div id="remote-react-root">` ter-render dua kali secara bersarang.
   - **Solusi:** `RemoteProvider.jsx` kini menggunakan `RemoteProviderContext` (`createContext(false)`). Jika sudah berada di dalam `<RemoteProvider>`, pembungkus bagian dalam langsung merender `<>{children}</>`.
2. **Sibling Duplicate `id` (Wajib Diperbaiki di Real Project):**
   - Ketika host merender **lebih dari satu instance** komponen secara paralel (misalnya 3x `<DirectoryItemRow>` dalam satu daftar), masing-masing React root tetap menghasilkan `<div id="remote-react-root">` sendiri di DOM.
   - Akibatnya, `document.getElementById('remote-react-root')` di `getPortalContainer()` selalu mengembalikan **instance pertama** saja, dan ID duplikat melanggar spesifikasi HTML.
   - **Rekomendasi Production:** Ganti scoping CSS dari `#remote-react-root` (ID) menjadi **class** `.remote-react-root` (di `postcss-prefix-selector`) dan berikan container portal per-instance via React Context (`ref`) bukan `document.getElementById`.

---

## Checklist Kesiapan Migrasi ke Real Project

### Tim Remote React
- [ ] Ekspos `./mountAdapter` dengan kontrak `{ update(nextProps), unmount() }` serta pembungkus provider internal (`TooltipProvider`, `RemoteProvider`, dll.).
- [ ] Pastikan `RemoteProvider` anti double-wrapping dan pertimbangkan migrasi scoping CSS dari `#id` ke `.class` + portal container berbasis `ref` (bukan `document.getElementById`).
- [ ] Hindari hard-redirect `window.location.replace()` / `window.location.reload()` pada mode embedded; terima `token` dan callback `onUnauthorized` via props.
- [ ] Pastikan `build.target: 'esnext'` dan seluruh dependency React pada `shared` memiliki fallback bundle internal (`eager: true` atau bundling aman saat `init({})` kosong).

### Tim Host (Angular / Vue)
- [ ] Buat service loader singleton dengan caching Promise dan mekanisme retry jika fetch pertama gagal.
- [ ] Gunakan directive bundler yang tepat (`/* @vite-ignore */` di Angular 19, `/* webpackIgnore: true */` + `removeComments: false` + fallback `new Function` di Angular 12).
- [ ] Bungkus seluruh callback props dengan `NgZone.run(...)` di host Angular dan selalu panggil `instance.unmount()` saat `ngOnDestroy` / `onBeforeUnmount`.
- [ ] Uji komponen Angular Material kompleks (`mat-table`, `mat-dialog`, `mat-form-field`, `mat-icon`) setelah `<style id="remote-react-styles">` ter-inject ke `<head>`.

### Tim DevOps / Infra
- [ ] Konfigurasi header CORS eksplisit (`Access-Control-Allow-Origin: https://host.domain.tld`) dan preflight `OPTIONS` pada Nginx/CDN milik remote React.
- [ ] Set `Cache-Control: no-cache, no-store, must-revalidate` khusus untuk `assets/remoteEntry.js` (biarkan chunk ber-hash tetap `immutable`).
- [ ] Pastikan protokol **HTTPS** konsisten antara host dan remote, serta whitelist domain remote di CSP (`script-src`, `connect-src`, `style-src`).

---

## Referensi Dokumen Lain
- [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) — Katalog error klasik & solusinya.
- [PRODUCTION_RISKS.md](./PRODUCTION_RISKS.md) — Bedah detail gap lab vs proyek production kantor.

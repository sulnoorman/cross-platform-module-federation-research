# Audit Teknis Remote React (Cross-Framework Consumption: Angular & Vue)

Ringkasan hasil audit *read-only* terhadap projek-projek remote React berbasis Module Federation. Seluruh nama fitur, entitas, dan URL internal telah diganti menggunakan nama generik.

---

## 1. Stack & Konfigurasi Build

Seluruh projek remote menggunakan stack yang seragam:

- **Versi Dependensi Utama:**
  - `react`: `^19.1.1`
  - `react-dom`: `^19.1.1`
  - `vite`: `npm:rolldown-vite@7.1.14` (di-pin lewat `devDependencies` dan `overrides.vite`)
  - `@originjs/vite-plugin-federation`: `^1.4.1`
  - **TypeScript:** **Tidak digunakan** — seluruh projek berbasis JavaScript/JSX (`jsconfig.json`, `tsx: false` pada `components.json`), hanya memasang `@types/react` dan `@types/react-dom` di `devDependencies` untuk bantuan IDE.
  - Pendukung utama lain: `react-router-dom` `7.13.2`, `tailwindcss` `^4.1.15`, `zustand` `^5.0.8`.

- **Konfigurasi `federation(...)` di `vite.config.js`:**
  - `filename`: `'remoteEntry.js'`
  - **Pola `exposes` (terdapat 2 tipe remote):**
    1. **Route-level Remote (mayoritas modul):** mengekspos 1 entry point rute modul:
       ```js
       exposes: {
         './featureRoutes': './src/core/AppRemoteEntry/index.jsx',
       }
       ```
    2. **Component-level Remote (remote UI bersama / widget):** mengekspos beberapa komponen UI langsung (dan ada pula modul yang mengekspos gabungan route + 1 komponen widget):
       ```js
       exposes: {
         './DirectoryPickerModal': './src/features/directory/components/DirectoryPickerModal.jsx',
         './DirectoryItemRow': './src/features/directory/components/DirectoryItemRow.jsx',
         './DirectoryItemList': './src/features/directory/components/DirectoryItemList.jsx',
       }
       ```
  - **Nested `remotes`:** Mayoritas modul route-level juga mengonsumsi remote komponen bersama (`remotes: { remoteSharedUI: 'https://<remote-host>/assets/remoteEntry.js' }`).
  - **Daftar `shared`:** `react` (`^19.1.1`), `react-dom` (`^19.1.1`), `react-router-dom` (`7.13.2`), `@base-ui/react`, serta ~15–18 paket `@radix-ui/react-*` (`dialog`, `popover`, `tooltip`, `tabs`, `select`, `dropdown-menu`, `accordion`, dll.). Seluruhnya dikonfigurasi `{ eager: true, singleton: true }`.
  - **Setting `build` & `preview`:**
    - `base: '/service/<module-slug>'` (pada modul route-level)
    - `build.target: 'esnext'`
    - `build.minify: false`
    - `build.sourcemap`: `true` (sebagian modul `false`)
    - `build.cssCodeSplit`: `false` pada mayoritas modul route-level; `true` pada remote component-level.
    - `preview: { port: 5174, cors: true }`

- **Cara Menjalankan Remote untuk Pengembangan/Testing:**
  - Mayoritas modul menyediakan script `"dev:mf": "npm run build && vite preview --port 5174"` (build sekali lalu serve via `vite preview` dengan CORS aktif — **tidak** menggunakan `vite build --watch`).
  - Remote component-level hanya menyediakan `"build": "vite build"` dan `"preview": "vite preview"`.

---

## 2. Pola Export & Kontrak Props (dari 2 contoh representatif)

- **Pola Export:** Seluruh entry yang di-expose menggunakan **default export komponen React langsung** (`export default RemoteEntry`, `export default DirectoryPickerModal`). **Belum ada** wrapper imperatif (`mount(el, props)` / `unmount()`) maupun Web Component.

- **Contoh 1 — `FeatureRoutes` (Pola Route-level Remote):**
  - Menerima `props` dengan properti utama `user` (`UserPayload` — object kompleks berisi data profil & `roles[]` hasil decode JWT).
  - `props.user` diteruskan ke `<AppAuthProvider user={props.user}>`, dan di sebagian modul seluruh `props` juga di-spread ke komponen halaman di dalam `<Route>`.
  - Tidak menerima callback function maupun `ReactNode`/`children`.

- **Contoh 2 — `DirectoryPickerModal` & `DirectoryItemRow` (Pola Component-level Remote):**
  - `DirectoryPickerModal({ open, handleClose, config = {}, handleSubmit })`:
    - **Primitif:** `open` (`boolean`).
    - **Object kompleks:** `config` (`{ title?: string, description?: string, selectedData?: SelectionItem | SelectionItem[], code?: string | null }`).
    - **Callback function:** `handleClose()` dan `handleSubmit(selectedResult, title)` (mengembalikan `SelectionItem[]` untuk mode multiple atau `SelectionItem | null` untuk mode single).
  - `DirectoryItemRow({ id, name, title, avatar = '', handleDelete })`:
    - **Primitif:** `id`, `name`, `title`, `avatar` (`string`).
    - **Callback function:** `handleDelete(id)` (opsional).
  - Tidak ada kontrak props `ReactNode`/`children` di level entry yang di-expose.

---

## 3. Ketergantungan ke Host (Context & Global State)

- **Asumsi Provider di Sisi Host:**
  - **React Router Context (wajib untuk Route-level Remote):** `FeatureRoutes` langsung memanggil `useRoutes(...)` atau `<Routes><Route .../></Routes>` dari `react-router-dom` **tanpa** membungkusnya dengan `<BrowserRouter>`/`<MemoryRouter>`. Remote mengasumsikan host sudah menyediakan Router context.
  - **Radix `TooltipProvider`:** Beberapa komponen (misal `DirectoryItemRow`) merender `<Tooltip>` (`@radix-ui/react-tooltip`) langsung tanpa membungkusnya dengan `<TooltipProvider>`.
  - **`next-themes` (`ThemeProvider`):** Komponen `AppInfoView` (terpasang di dalam `FeatureRoutes`) merender `<Toaster>` (Sonner) yang memanggil `useTheme()` dari `next-themes` (memiliki fallback `'system'`, namun bergantung pada class `.dark` jika ingin sinkronisasi tema).
  - **Provider yang sudah self-contained:** State management (`Zustand`), Auth (`AppAuthProvider` internal), serta Toast/Loader (`AppInfoView`) sudah dibundel di dalam remote sendiri — tidak bergantung pada Redux, `QueryClientProvider`, atau AuthContext milik host.

- **Ketergantungan Global State & Browser API:**
  - **`sessionStorage`:** Membaca & menulis `token`, `refreshToken`, `authType` (digunakan oleh `AppAuthProvider` dan HTTP client `axios`), serta riwayat navigasi internal.
  - **`localStorage`:** Membaca & menulis `redirectPath` dan `lastPath`.
  - **`window.location` & `window.history`:** Membaca query parameter `?token=`/`?refresh_token=`, memanggil `window.history.replaceState(...)`, `window.location.replace(...)` (redirect SSO/logout), `window.location.reload()` (saat refresh token gagal di interceptor), serta `window.addEventListener('resize', ...)`.
  - Tidak ditemukan pembacaan `document.cookie`, properti global custom `window.*`, maupun `CustomEvent`.

---

## 4. Arsitektur Styling & CSS

- **Styling Stack:** **Tailwind CSS v4** (`^4.1.15` via `@tailwindcss/vite` & `@tailwindcss/postcss`), `tailwindcss-animate` / `tw-animate-css`, `class-variance-authority`, `tailwind-merge`, dan **shadcn/ui** (`new-york`) di atas **Radix UI** (`@radix-ui/react-*`) + `@base-ui/react`.
- **Mekanisme Import & Isolasi CSS:**
  - Setiap komponen/entry yang di-expose dibungkus oleh `<RemoteProvider>`, yang meng-import `src/index.css?inline` sebagai string lalu menyuntikkannya ke `<head>` sebagai `<style id="<module>-styles">`.
  - Pada remote component-level, `@/index.css` juga di-import langsung di dalam file komponen yang di-expose.
  - Di `postcss.config.js`, dipasang `postcss-prefix-selector` untuk memberi prefix `#<module>-root` pada selector CSS, sementara `<RemoteProvider>` merender wrapper `<div id="<module>-root" className="w-full">`.
- **CSS Reset/Preflight, CSS Variables Global, & Portal:**
  - **Preflight & Base Rules:** `src/index.css` memuat `@import 'tailwindcss'` (termasuk preflight) dan `@layer base { * { ... } body { ... } }`. Karena `postcss-prefix-selector` mengecualikan `/^:root/`, `/^html/`, `/^body/`, `/^\*/`, `/^::before/`, `/^::after/`, aturan global tersebut **tetap bocor ke seluruh dokumen host**.
  - **CSS Variables Global:** Puluhan token tema (`--background`, `--foreground`, `--card`, `--border`, `--ring`, dll. berbasis `oklch(...)`) didefinisikan secara global di `:root` dan `.dark`.
  - **Portal:** Komponen Radix (`Dialog`, `Tooltip`, `Popover`, dll.) tidak langsung merender ke `document.body`, melainkan memakai helper `getPortalContainer()` yang mencari `#<module>-root` lalu membuat `<div data-module-portal>` di dalamnya (fallback ke `document.body` jika `#<module>-root` tidak ditemukan). Untuk overlay `position: fixed` tertentu (misal `dnd-kit`), helper `getOverlayContainer()` menempelkan `<div id="<module>-root" data-module-overlay-root>` langsung ke `document.body`.

---

## 5. Potensi Hambatan Cross-Framework (Angular & Vue)

1. **Tidak Ada Mounting Adapter (`mount`/`unmount`):** Karena yang di-expose adalah komponen React murni, host Angular/Vue tidak bisa me-render-nya langsung ke template. Host perlu menyediakan *React bridge* (`createRoot` / `root.unmount()` yang diikat ke `ngOnDestroy` / `onUnmounted`), atau remote perlu menambahkan expose wrapper imperatif / Web Component.
2. **Konflik Router & Shared Scope React:**
   - Pola `FeatureRoutes` akan langsung error jika di-mount tanpa ancestor `<BrowserRouter>`/`<MemoryRouter>`, dan integrasinya dengan Angular Router / Vue Router rentan konflik sinkronisasi URL & browser history.
   - Konfigurasi `shared` (`react`, `react-dom`, `react-router-dom`, dan ~15 paket Radix dengan `eager: true, singleton: true`) mengasumsikan host React ikut menyediakan shared scope. Selain itu, adanya *nested federation* ke remote UI bersama berisiko menyebabkan duplikasi instance React jika shared scope tidak terkelola dengan benar di host non-React.
3. **Missing `TooltipProvider` & Side-Effect Navigasi Global:**
   - Komponen seperti `DirectoryItemRow` membutuhkan `<TooltipProvider>` di atasnya agar Radix Tooltip tidak error saat di-mount standalone.
   - Manipulasi `window.location.replace`, `window.location.reload`, `window.history.replaceState`, dan pembacaan langsung `sessionStorage` (`token`, `refreshToken`) dapat berbenturan dengan mekanisme autentikasi dan routing milik host Angular/Vue.
4. **Kebocoran CSS Global & Duplicate DOM `id`:**
   - Preflight Tailwind v4, rule `*`/`body`, dan variabel `:root` yang di-inject ke `document.head` berpotensi merusak styling aplikasi Angular/Vue (atau tertimpa oleh CSS host).
   - `RemoteProvider` memakai static `id="<module>-root"`. Jika komponen yang sama di-mount lebih dari satu kali pada satu halaman Angular/Vue (misal beberapa instance `DirectoryItemRow`), akan terjadi duplikasi `id` sehingga `getPortalContainer()` (`document.getElementById`) selalu menargetkan instance pertama.
   - Jika host mencoba mengisolasi styling remote memakai **Shadow DOM**, injeksi `<style>` ke `document.head` dan lookup `document.getElementById` milik `RemoteProvider` / `getPortalContainer()` tidak akan bekerja tanpa penyesuaian.
5. **Kompatibilitas Format Output Federation:**
   - `@originjs/vite-plugin-federation` + `rolldown-vite` menghasilkan `remoteEntry.js` berformat **native ESM** (`build.target: 'esnext'`). Host Vue (Vite) relatif lebih mudah mengonsumsinya dibanding host Angular yang memakai Webpack/esbuild builder (membutuhkan loader/federation runtime yang mendukung remote ESM).

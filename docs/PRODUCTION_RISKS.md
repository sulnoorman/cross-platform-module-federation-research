# Real Project & Production Reality Check (Gap Lab vs Proyek Kantor)

Di lingkungan lab (`localhost`), seluruh host berjalan mulus karena 5 syarat teknis sudah dikondisikan sejak awal. Saat implementasi dipindahkan ke proyek produksi kantor, ada **6 risiko nyata** yang wajib diantisipasi sejak fase arsitektur.

---

## 1. CORS di Server Production (Nginx / CDN)

- **Di Lab:** Cukup menambahkan `preview: { cors: true }` di `vite.config.js` yang otomatis mengirim `Access-Control-Allow-Origin: *`.
- **Di Production:** Browser akan memblokir dynamic ESM `import()` lintas origin jika header CORS tidak tepat. Jika aplikasi memakai cookie/credentials (`withCredentials: true`), nilai `*` **ditolak browser** — origin host harus didefinisikan secara eksplisit dan preflight `OPTIONS` wajib ditangani.

### Contoh Konfigurasi Nginx (Server Remote React)
```nginx
location /assets/ {
    # Ganti dengan domain host Angular/Vue yang diizinkan (jangan '*' jika pakai credentials)
    add_header 'Access-Control-Allow-Origin' 'https://portal-host.company.tld' always;
    add_header 'Access-Control-Allow-Methods' 'GET, OPTIONS' always;
    add_header 'Access-Control-Allow-Headers' 'Origin, Content-Type, Accept, Authorization' always;

    if ($request_method = 'OPTIONS') {
        add_header 'Access-Control-Max-Age' 1728000;
        add_header 'Content-Length' 0;
        return 204;
    }

    try_files $uri =404;
}
```

---

## 2. CSP (Content Security Policy) & HTTPS Mixed Content

- **CSP:** Jika server host Angular/Vue menerapkan header `Content-Security-Policy` ketat, memuat script dari domain remote React akan diblokir browser. Domain remote wajib masuk whitelist:
  - `script-src`: domain `remoteEntry.js` dan chunk JS remote.
  - `connect-src`: domain API backend yang dipanggil oleh komponen remote.
  - `style-src`: `'unsafe-inline'` atau nonce/hash jika `RemoteProvider` masih meng-inject `<style>` ke `document.head`.
- **HTTPS Mixed Content:** Host yang berjalan di `https://` **tidak dapat** memuat `remoteEntry.js` dari `http://`. Baik host maupun remote wajib sama-sama menggunakan HTTPS dengan sertifikat valid.

---

## 3. Cache Busting `remoteEntry.js`

- **Masalah:** Berbeda dari chunk JS biasa (`DirectoryPickerModal-CeQj7WdS.js`) yang memiliki content hash, nama file **`remoteEntry.js` bersifat statis**. Jika browser atau CDN men-cache `remoteEntry.js` versi lama, lalu tim remote melakukan deploy baru (yang mengubah hash chunk di `dist/assets/`), maka host akan mencoba memuat hash chunk lama dan langsung gagal dengan **HTTP 404**.
- **Solusi (kombinasikan keduanya):**
  1. **Header Nginx khusus `remoteEntry.js`:**
     ```nginx
     location = /assets/remoteEntry.js {
         add_header 'Cache-Control' 'no-cache, no-store, must-revalidate' always;
         add_header 'Pragma' 'no-cache' always;
         add_header 'Expires' '0' always;
         add_header 'Access-Control-Allow-Origin' 'https://portal-host.company.tld' always;
     }
     ```
  2. **Dynamic cache-buster query param di loader host** (opsional jika melewati CDN agresif):
     ```ts
     const url = `${REMOTE_ENTRY_URL}?v=${Math.floor(Date.now() / 60000)}`
     ```

---

## 4. Bentrok Auth, `sessionStorage`, & Beda SSO (Axios Interceptor)

- **Temuan Audit Proyek Kantor:** Remote React membaca `token`, `refreshToken`, dan `authType` langsung dari `sessionStorage`, serta memiliki interceptor Axios yang memanggil `window.location.replace(AUTH_LOGOUT)` atau `window.location.reload()` ketika refresh token gagal.
- **Risiko di Host Angular/Vue:**
  - Jika kunci penyimpanan token host berbeda (mis. host menyimpan di `localStorage`, NgRx/service, atau cookie HttpOnly), request API dari komponen remote akan selalu `401 Unauthorized`.
  - Jika interceptor remote memicu `window.location.reload()` atau `window.location.replace()`, **seluruh aplikasi Angular/Vue akan ikut ter-reload paksa**, menghapus form/state user yang belum disimpan.

Penting membedakan **2 skenario auth** karena solusinya berbeda:

### Skenario 4A — SSO Sama, Hanya Beda Tempat Simpan Token
Backend remote menerima JWT yang sama dengan host Angular, hanya saja lokasi penyimpanannya berbeda. Selesai di level frontend dengan **Dependency Injection callback** (Remote React **tidak** meng-import service Angular apa pun):

1. **Di sisi Remote React (`src/lib/remoteAuthConfig.js` & `mountAdapter.jsx`):**
   ```js
   // remoteAuthConfig.js — konfigurasi auth in-memory di sisi Remote React
   let customAuth = null

   export function setRemoteAuth(authConfig) {
     customAuth = authConfig || null
   }

   export async function resolveAuthToken() {
     // Jika host mengirim getToken(), pakai itu; jika tidak, fallback ke sessionStorage eksisting
     if (customAuth?.getToken) {
       return await customAuth.getToken()
     }
     return sessionStorage.getItem('token')
   }

   export function handleRemoteUnauthorized() {
     if (customAuth?.onUnauthorized) {
       customAuth.onUnauthorized() // Delegasikan ke host (JANGAN reload paksa)
       return true
     }
     return false // Fallback ke flow standalone
   }
   ```
   ```js
   // mountAdapter.jsx — hanya meneruskan config generik, TIDAK tahu soal Angular/Vue
   export function mountReactComponent(container, componentName, initialProps = {}) {
     if (initialProps.auth) setRemoteAuth(initialProps.auth)
     // ... createRoot & render
     return {
       update(nextProps = {}) {
         if (nextProps.auth) setRemoteAuth(nextProps.auth)
         render(nextProps)
       },
       unmount() { root.unmount() },
     }
   }
   ```
   Di `apiClient.js` (Axios interceptor remote): request interceptor memanggil `await resolveAuthToken()`, dan response interceptor `401` mengecek `if (handleRemoteUnauthorized()) return` sebelum menjalankan redirect/reload standalone.

2. **Di sisi Host Angular (`app.component.ts`):**
   ```ts
   // Di sinilah Angular AuthService di-inject secara normal lewat Angular DI
   constructor(private readonly authService: AuthService) {}

   modalProps = {
     open: this.isModalOpen,
     handleClose: this.handleClose,
     handleSubmit: this.handleSubmit,
     auth: {
       getToken: () => this.authService.getAccessToken(),
       onUnauthorized: () => this.authService.logoutOrRefresh(),
     },
   }
   ```

### Skenario 4B — Beda SSO / Beda Identity Provider (Token A ≠ Token B)
Jika host Angular login memakai **SSO A** sedangkan API remote hanya memvalidasi JWT dari **SSO B**, melempar Token A lewat `mountAdapter` **tetap akan ditolak (`401 Unauthorized`)** karena *issuer* dan *signature*-nya berbeda. Solusinya berada di level arsitektur backend/integrasi:

| Opsi | Mekanisme | Kelebihan | Kekurangan |
| --- | --- | --- | --- |
| **1. BFF Proxy / Token Exchange (Rekomendasi)** | Backend host Angular menyediakan endpoint proxy atau menukar Token A → Token B (OAuth Token Exchange / service-to-service). `mountAdapter` menerima `apiBaseUrl` (mengarah ke BFF host) + `getToken` (Token A). | Komponen remote tetap pegang logic fetch-nya; aman di server-side; zero perubahan di SSO B. | Butuh endpoint proxy/exchange di backend host Angular. |
| **2. Inject `fetcher` / `dataProvider` via Props** | Komponen remote menerima optional prop `fetcher` (mis. `fetchItems(query)`). Jika dikirim oleh host Angular, komponen memakai fungsi tersebut alih-alih Axios internalnya. | Paling *decoupled*; host bebas mengatur auth & API sendiri; tidak perlu ubah backend remote. | Kontrak bentuk response harus disepakati; kurang ideal jika modal punya banyak endpoint internal. |
| **3. Multi-Issuer di API Gateway / Backend Remote** | API Gateway / backend remote dikonfigurasi memercayai JWKS/Issuer dari SSO A dan SSO B sekaligus (dengan pemetaan *claim* user yang sama). | Frontend paling sederhana (cukup pakai pola Skenario 4A). | Butuh persetujuan tim Security/Backend dan konsistensi *claim* antar SSO. |

---

## 5. Kebocoran CSS Preflight Tailwind v4 & Duplikasi DOM `id`

- **Kebocoran Preflight:** Di `postcss.config.js`, `postcss-prefix-selector` mengecualikan `:root`, `html`, `body`, `*`, `::before`, `::after`. Akibatnya, saat `<style id="remote-react-styles">` di-inject ke `<head>`:
  - Rule `body { background-color: var(--background); color: var(--foreground); }` dan `* { border-color: var(--border); }` **bocor ke seluruh halaman host**.
  - Pada host Angular 12 dengan Angular Material (`mat-table`, `mat-dialog`, `mat-form-field`, `mat-icon`) atau Vanilla CSS, preflight Tailwind v4 dapat menggeser margin/padding, mengubah ketebalan border, atau menimpa variabel `:root`.
- **Duplikasi DOM `id="#remote-react-root"`:**
  - Meski nested double-wrapping sudah dicegah via `RemoteProviderContext`, merender beberapa instance komponen paralel (mis. banyak `DirectoryItemRow`) tetap menciptakan banyak `<div id="remote-react-root">` di DOM.
  - Helper `getPortalContainer()` yang memanggil `document.getElementById('remote-react-root')` akan selalu mengarahkan portal ke instance pertama saja.
- **Rekomendasi Production:**
  1. Matikan/bungkus Preflight Tailwind di build remote (`@import "tailwindcss/theme.css"` + `@import "tailwindcss/utilities.css"` tanpa `preflight.css`, atau scopekan reset secara ketat ke `.remote-react-root`).
  2. Ganti prefix selector dari `#remote-react-root` menjadi class `.remote-react-root` dan gunakan portal container berbasis React `ref` per-instance.

---

## 6. Nested Remote (`remoteSharedUI`) & Route-level Remote (`FeatureRoutes`)

- **Nested Remote:** Di proyek kantor, banyak modul remote juga mengonsumsi remote UI bersama di dalamnya. Saat dijalankan dari host non-React dengan `remote.init({})`, setiap remote yang memiliki shared scope terpisah berpotensi memuat salinan React sendiri jika versi/singleton tidak tersinkronisasi — yang bisa memicu error *Invalid Hook Call* atau context terputus.
- **Route-level Remote (`FeatureRoutes`):**
  - Komponen route-level mengasumsikan adanya `<BrowserRouter>` dari `react-router-dom` milik host.
  - **Tidak direkomendasikan** untuk di-mount langsung di dalam Angular Router / Vue Router karena akan terjadi bentrok manipulasi `window.history` (URL sinkron sebagian, tombol Back browser tidak konsisten).
  - Jika memang terpaksa menyematkan modul multi-halaman di Angular/Vue, bungkus dengan `<MemoryRouter>` di dalam `mountAdapter` agar navigasi internal remote terisolasi dari URL utama host (atau sinkronkan secara eksplisit lewat callback `onRouteChange`).

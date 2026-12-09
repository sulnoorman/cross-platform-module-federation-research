# Katalog Error & Troubleshooting Cross-Framework Module Federation

Daftar error yang paling sering muncul saat mengonsumsi remote React (`@originjs/vite-plugin-federation`) dari host React, Vue 3, Angular 19, dan Angular 12, beserta akar penyebab dan solusinya.

---

## 1. Bundler Mencegat `import(url)` (`Module not found` / `Critical dependency`)

### Contoh Pesan Error
- **Angular 12 (Webpack 5):**
  ```text
  Warning: Critical dependency: the request of a dependency is an expression
  Error: Cannot find module 'http://localhost:5174/assets/remoteEntry.js'
  ```
- **Angular 19 (esbuild / Vite dev server):**
  ```text
  The above dynamic import cannot be analyzed by Vite.
  Failed to resolve import "http://localhost:5174/assets/remoteEntry.js"
  ```

### Penyebab
1. Lupa menambahkan magic comment `/* webpackIgnore: true */` (Webpack 5) atau `/* @vite-ignore */` (Vite / Angular 19).
2. Di `tsconfig.json`, `"module"` masih diset `"commonjs"` sehingga TypeScript mengubah `import(url)` menjadi `require(url)`.
3. Di Angular 12, `"removeComments": true` menghapus komentar `/* webpackIgnore: true */` sebelum sempat dibaca Webpack.

### Solusi
- Pastikan `tsconfig.json` memakai `"module": "es2020"` (atau `"esnext"`) dan `"removeComments": false`.
- Gunakan `import(/* @vite-ignore */ url)` di Angular 19 / Vite.
- Gunakan `import(/* webpackIgnore: true */ url)` dengan fallback `new Function('u', 'return import(u)')(url)` di Angular 12.

---

## 2. `Failed to fetch dynamically imported module` / CORS Error

### Contoh Pesan Error
```text
TypeError: Failed to fetch dynamically imported module: http://localhost:5174/assets/remoteEntry.js
Access to script at 'http://localhost:5174/assets/remoteEntry.js' from origin 'http://localhost:4202' has been blocked by CORS policy
```

### Penyebab
1. `remote-react` belum di-build (`dist/assets/remoteEntry.js` belum ada) atau dijalankan memakai `vite dev` alih-alih `vite build && vite preview`.
2. Server remote (preview/Nginx) belum mengirim header `Access-Control-Allow-Origin`.
3. Port `5174` sedang mati atau diblokir firewall/VPN.

### Solusi
- Jalankan remote via `bun run dev:remote-react` (`vite build && vite preview --port 5174`) dengan `preview: { cors: true }` di `vite.config.js`.
- Di production, tambahkan header CORS di Nginx/CDN (lihat [PRODUCTION_RISKS.md](./PRODUCTION_RISKS.md)).
- Verifikasi akses langsung ke `http://localhost:5174/assets/remoteEntry.js` lewat browser — harus mengembalikan HTTP `200` berisi kode JavaScript ESM.

---

## 3. UI Angular Membeku / Tidak Ter-update Setelah Klik Tombol di React

### Gejala
User mengklik tombol **Simpan** atau ikon **Hapus** di dalam `DirectoryPickerModal` / `DirectoryItemRow`, console log membuktikan callback terpanggil dan state Angular berubah, tetapi tampilan (counter / daftar item / status modal) baru berubah setelah user mengklik area lain di halaman Angular.

### Penyebab
Event klik di dalam komponen React berjalan di luar zona deteksi perubahan Angular (*outside NgZone*), sehingga Zone.js tidak tahu ada perubahan state yang perlu dirender ulang.

### Solusi
Bungkus semua function prop yang diteruskan ke React dengan `this.ngZone.run(...)` di dalam `<app-react-wrapper>`:
```ts
if (typeof value === 'function') {
  wrapped[key] = (...args: unknown[]) =>
    this.ngZone.run(() => (value as (...a: unknown[]) => unknown)(...args))
}
```
Dan jalankan `mountReactComponent(...)` / `instance.update(...)` di dalam `this.ngZone.runOutsideAngular(...)` agar event internal React (seperti hover/scroll) tidak memicu change detection Angular yang tidak perlu.

---

## 4. Crash Radix Tooltip / Missing Context Provider

### Contoh Pesan Error
```text
Error: `Tooltip` must be used within `TooltipProvider`
```
atau untuk Route-level Remote:
```text
Error: useRoutes() may be used only in the context of a <Router> component.
```

### Penyebab
Komponen UI React di-expose mentah dengan asumsi host adalah aplikasi React yang sudah memasang `<TooltipProvider>` atau `<BrowserRouter>` di root. Host Vue/Angular tidak memiliki React Context provider tersebut.

### Solusi
Selalu bungkus komponen yang di-mount di dalam `mountAdapter.jsx` dengan seluruh provider yang dibutuhkan (`<TooltipPrimitive.Provider>`, `<RemoteProvider>`, dll.), sehingga komponen bersifat *self-contained* bagi host non-React.

---

## 5. Memory Leak atau Props Modal Tidak Berubah Saat State Host Berubah

### Gejala
- Modal tidak mau terbuka saat tombol di Vue/Angular diklik (`open: true` diabaikan).
- Saat berpindah halaman di Angular/Vue, listener/DOM portal milik React tertinggal di memori (*memory leak*).

### Penyebab
1. Wrapper lupa memanggil `instance.update(nextProps)` di `watch` (Vue) atau `ngOnChanges` (Angular).
2. Di Angular, referensi object `props` dimutasi secara *in-place* (mis. `this.modalProps.open = true`) sehingga `ngOnChanges` tidak terpicu.
3. Wrapper lupa memanggil `instance.unmount()` di `onBeforeUnmount` (Vue) atau `ngOnDestroy` (Angular).

### Solusi
- Selalu buat referensi object baru saat mengubah props di Angular (`this.modalProps = { ...this.modalProps, open: true }`) atau gunakan Angular Signals (`computed`).
- Pastikan `instance.update(nextProps)` dipanggil pada setiap perubahan props dan `instance.unmount()` selalu dipanggil saat komponen host di-destroy (termasuk guard `isDestroyed` bila unmount terjadi sebelum dynamic `import()` selesai).

---

## 6. Angular 12: `ERR_OSSL_EVP_UNSUPPORTED` / Gagal Install Dependency

### Contoh Pesan Error
```text
Error: error:0308010C:digital envelope routines::unsupported
  code: 'ERR_OSSL_EVP_UNSUPPORTED'
```
atau:
```text
Node.js version v22.x detected. The Angular CLI requires a minimum Node.js version of either v12.14 or v14.15.
```

### Penyebab
Terminal aktif masih memakai Node 18/20/22 (OpenSSL 3) saat menjalankan Angular CLI 12 + Webpack 5 yang dibuat untuk Node 14/16 (OpenSSL 1.1).

### Solusi
- Pindah ke Node 16 sebelum menjalankan perintah apa pun di `apps/host-angular-12`:
  ```bash
  nvm use 16
  node -v   # pastikan v16.x
  cd apps/host-angular-12
  npm install
  npm run dev
  ```
- Jangan pernah menggabungkan `apps/host-angular-12` ke dalam root `workspaces` agar `node_modules`-nya tetap terisolasi dari aplikasi Node 22 / Bun.

---

## 7. Double-Wrapping `<div id="remote-react-root">` & Konflik `id` Duplikat

### Gejala
- Di DevTools tampak `<div id="remote-react-root"><div id="remote-react-root">...</div></div>` bersarang ganda.
- Saat 2+ `DirectoryItemRow` dirender bersamaan, terdapat beberapa elemen dengan `id="remote-react-root"` yang sama.

### Penyebab & Solusi
- **Nested double-wrapping:** terjadi karena `mountAdapter` dan komponen target sama-sama merender `<RemoteProvider>`. Di lab ini sudah diperbaiki menggunakan `RemoteProviderContext` di `RemoteProvider.jsx`.
- **Sibling duplicate `id`:** terjadi karena tiap instance React root merender `id="remote-react-root"` statis. Untuk production, ubah selector prefix dari `#remote-react-root` menjadi class `.remote-react-root` dan gunakan portal container berbasis React `ref` per-instance.

import React from 'react'

const SECTIONS = [
  { id: 'arsitektur', label: '1. Arsitektur & Flow' },
  { id: 'konsep', label: '2. Kenapa Ada Ini & Itu?' },
  { id: 'kode', label: '3. Bedah Kode Kunci' },
  { id: 'error', label: '4. Katalog Error' },
  { id: 'production', label: '5. Production Reality Check' },
  { id: 'checklist', label: '6. Checklist Kesiapan' },
]

const HOST_REACT_CODE = `// 1. apps/host-react/vite.config.js — Registrasi Remote & Shared Singleton
federation({
  name: 'hostReact',
  remotes: {
    remoteReact: 'http://localhost:5174/assets/remoteEntry.js', // ESM remoteEntry
  },
  shared: {
    react: { eager: true, singleton: true, requiredVersion: '^19.1.1' },
    'react-dom': { eager: true, singleton: true, requiredVersion: '^19.1.1' },
    'react-router-dom': { eager: true, singleton: true, requiredVersion: '7.13.2' },
    // Explicit version wajib di rolldown-vite agar plugin tidak resolve <pkg>/package.json
    '@radix-ui/react-dialog': { singleton: true, eager: true, requiredVersion: '^1.1.15', version: '^1.1.15' },
    '@radix-ui/react-tooltip': { singleton: true, eager: true, requiredVersion: '^1.2.8', version: '^1.2.8' },
  },
})

// 2. apps/host-react/src/App.jsx — Konsumsi Langsung via React.lazy + Suspense + ErrorBoundary
const RemoteDirectoryPickerModal = React.lazy(() =>
  import('remoteReact/DirectoryPickerModal') // Di-resolve oleh plugin federation saat runtime
)
const RemoteDirectoryItemRow = React.lazy(() =>
  import('remoteReact/DirectoryItemRow')
)

// Host React menyediakan TooltipProvider & BrowserRouter agar komponen remote tidak crash
<TooltipPrimitive.Provider>
  <BrowserRouter>
    <RemoteErrorBoundary>
      <Suspense fallback={<div>Memuat komponen remote...</div>}>
        <RemoteDirectoryPickerModal
          open={modalOpen}
          handleClose={() => setModalOpen(false)}
          handleSubmit={(result) => setSelectedItems(result)}
        />
      </Suspense>
    </RemoteErrorBoundary>
  </BrowserRouter>
</TooltipPrimitive.Provider>`

const NGINX_SNIPPET = `location = /assets/remoteEntry.js {
    # WAJIB no-cache agar host selalu mendapat manifest chunk hash terbaru
    add_header 'Cache-Control' 'no-cache, no-store, must-revalidate' always;
    add_header 'Access-Control-Allow-Origin' 'https://portal-host.company.tld' always;
}

location /assets/ {
    add_header 'Access-Control-Allow-Origin' 'https://portal-host.company.tld' always;
    add_header 'Access-Control-Allow-Methods' 'GET, OPTIONS' always;
    add_header 'Access-Control-Allow-Headers' 'Origin, Content-Type, Accept, Authorization' always;
    if ($request_method = 'OPTIONS') { return 204; }
    try_files $uri =404;
}`

const ERRORS = [
  {
    title: '1. Bundler Mencegat import(url) (Module not found / Critical dependency)',
    message:
      "Module not found / Critical dependency: the request of a dependency is an expression (atau Failed to resolve import 'http://localhost:5174/assets/remoteEntry.js')",
    cause:
      'Pada host non-Vite MF (Angular 19 / Angular 12), bundler mencoba mem-bundle URL eksternal saat build karena lupa komentar /* @vite-ignore */ atau /* webpackIgnore: true */, atau tsconfig.json masih memakai "module": "commonjs".',
    fix: 'Gunakan "module": "es2020" / "esnext" + "removeComments": false di tsconfig, lalu pasang /* @vite-ignore */ (Vite/Angular 19) atau /* webpackIgnore: true */ + fallback new Function (Angular 12). Di host-react sendiri, ini ditangani oleh @originjs/vite-plugin-federation.',
  },
  {
    title: '2. Failed to fetch dynamically imported module / CORS Error',
    message:
      'TypeError: Failed to fetch dynamically imported module: http://localhost:5174/assets/remoteEntry.js (blocked by CORS policy)',
    cause:
      'remote-react belum di-build (dijalankan dengan vite dev bukan vite build && vite preview), port 5174 mati, atau header Access-Control-Allow-Origin belum diaktifkan.',
    fix: 'Jalankan bun run dev:remote-react (vite build && vite preview --port 5174) dengan preview.cors: true. Di production, atur CORS di Nginx/CDN.',
  },
  {
    title: '3. UI Angular Membeku Setelah Klik Tombol di Dalam React',
    message:
      'Tidak ada error di console, tetapi state/counter di host Angular tidak berubah sampai user mengklik area lain.',
    cause:
      'Event klik di dalam React tree berjalan di luar Angular Zone (outside NgZone) sehingga Zone.js tidak memicu change detection.',
    fix: 'Bungkus semua callback props dengan ngZone.run(...) di wrapper Angular. (Di host-react hal ini tidak terjadi karena memakai satu React fiber tree yang sama.)',
  },
  {
    title: '4. Crash Radix Tooltip / Missing Context Provider',
    message: 'Error: `Tooltip` must be used within `TooltipProvider`',
    cause:
      'DirectoryItemRow merender Radix <Tooltip> tanpa <TooltipProvider> di dalamnya karena mengasumsikan host React sudah menyediakannya (sama halnya FeatureRoutes mengasumsikan <BrowserRouter>).',
    fix: 'Di host-react, pasang <TooltipPrimitive.Provider> dan <BrowserRouter> di root App.jsx. Untuk host non-React (Vue/Angular), bungkus di dalam mountAdapter.jsx.',
  },
  {
    title: '5. Memory Leak atau Props Modal Tidak Berubah',
    message:
      'Modal tidak terbuka saat state berubah, atau DOM portal/listener tertinggal saat pindah halaman.',
    cause:
      'Pada wrapper imperatif non-React, lupa memanggil instance.update(nextProps) saat props berubah, memutasi object props secara in-place, atau lupa memanggil instance.unmount() saat destroy.',
    fix: 'Selalu panggil instance.update(nextProps) dengan referensi object baru dan pastikan instance.unmount() dipanggil pada onBeforeUnmount / ngOnDestroy.',
  },
  {
    title: '6. Khusus Angular 12: ERR_OSSL_EVP_UNSUPPORTED / Gagal Install',
    message:
      "Error: error:0308010C:digital envelope routines::unsupported (code: 'ERR_OSSL_EVP_UNSUPPORTED')",
    cause:
      'Terminal aktif masih menjalankan Node 18/20/22 (OpenSSL 3) saat menjalankan Angular CLI 12 + Webpack 5 yang membutuhkan Node 16.',
    fix: 'Jalankan nvm use 16 sebelum npm install / npm run dev di apps/host-angular-12, dan jangan pernah melakukan workspace hoisting di root.',
  },
]

export default function DocsPage() {
  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="rounded-lg border bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-block rounded-full bg-slate-900 px-3 py-0.5 text-xs font-semibold text-white">
              Baseline Host — React 19 + Rolldown-Vite
            </span>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">
              Dokumentasi Teknis Module Federation (Host React)
            </h2>
          </div>
        </div>
        <p className="mt-2 text-sm text-slate-600">
          Panduan arsitektur, bedah kode, katalog error, dan evaluasi risiko
          production dari perspektif <code>host-react</code> (baseline yang
          mereplikasi portal React eksisting kantor).
        </p>

        {/* Quick Section Nav */}
        <div className="mt-4 flex flex-wrap gap-2 border-t pt-4">
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="rounded-md border bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              {s.label}
            </a>
          ))}
        </div>
      </div>

      {/* Section 1: Arsitektur & Flow */}
      <section
        id="arsitektur"
        className="rounded-lg border bg-white p-6 shadow-sm"
      >
        <h3 className="text-lg font-bold text-slate-900">
          1. Arsitektur &amp; Flow Eksekusi
        </h3>
        <p className="mt-1 text-sm text-slate-600">
          Berbeda dari host non-React yang membutuhkan <code>mountAdapter</code>
          , <code>host-react</code> mengonsumsi komponen React langsung lewat{' '}
          <code>@originjs/vite-plugin-federation</code> dan berbagi instance{' '}
          <code>react</code>, <code>react-dom</code>, serta{' '}
          <code>react-router-dom</code> secara singleton.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-5">
          {[
            {
              step: 'Step 1',
              title: 'remoteEntry.js',
              desc: 'remote-react (port 5174) menyajikan manifest ESM via vite preview.',
            },
            {
              step: 'Step 2',
              title: 'Shared Singleton',
              desc: 'Plugin MF menegosiasikan 1 instance React, Router, & Radix.',
            },
            {
              step: 'Step 3',
              title: 'React.lazy()',
              desc: 'Host memuat komponen langsung di dalam <Suspense> & ErrorBoundary.',
            },
            {
              step: 'Step 4',
              title: 'Props & Callback',
              desc: 'State host mengalir sebagai props; klik di remote memanggil callback.',
            },
            {
              step: 'Step 5',
              title: 'Unmount Alami',
              desc: 'React reconciler membersihkan DOM & effect saat route/komponen hilang.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-md border bg-slate-50 p-3 text-xs"
            >
              <div className="font-bold text-slate-900">{item.step}</div>
              <div className="mt-0.5 font-semibold text-indigo-700">
                {item.title}
              </div>
              <p className="mt-1 text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Kenapa Ada Ini & Itu? */}
      <section id="konsep" className="rounded-lg border bg-white p-6 shadow-sm">
        <h3 className="text-lg font-bold text-slate-900">
          2. Kenapa Ada Ini &amp; Itu? (Bedah Konsep)
        </h3>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-700">
          <li>
            <strong>
              <code>shared</code> dengan <code>eager: true, singleton: true</code>
              :
            </strong>{' '}
            Menjamin hanya ada 1 instance React &amp; Radix Context di memori
            (mencegah <em>Invalid Hook Call</em>), sekaligus memastikan remote
            tetap punya fallback bundle ketika host non-React memanggil{' '}
            <code>remote.init({})</code>.
          </li>
          <li>
            <strong>
              Explicit <code>version</code> pada paket <code>@radix-ui/*</code>:
            </strong>{' '}
            Pada <code>rolldown-vite</code>, plugin federation gagal melakukan{' '}
            <code>this.resolve(&apos;@radix-ui/.../package.json&apos;)</code>{' '}
            karena subpath <code>./package.json</code> tidak diekspos di{' '}
            <code>exports</code>. Menulis <code>version</code> eksplisit
            menghindari error build tersebut.
          </li>
          <li>
            <strong>
              <code>mountAdapter</code> (untuk host non-React):
            </strong>{' '}
            <code>host-react</code> tidak memakainya, tetapi{' '}
            <code>remote-react</code> tetap mengeksposnya agar Vue &amp; Angular
            bisa me-mount komponen React lewat <code>createRoot</code> +{' '}
            <code>{`{ update, unmount }`}</code>.
          </li>
          <li>
            <strong>
              <code>RemoteProviderContext</code> (Anti Double-Wrapping):
            </strong>{' '}
            Mencegah <code>&lt;div id=&quot;remote-react-root&quot;&gt;</code>{' '}
            ter-render bersarang dua kali saat komponen dipakai lewat{' '}
            <code>mountAdapter</code>, namun tetap aktif ketika{' '}
            <code>host-react</code> meng-import komponen secara langsung.
          </li>
          <li>
            <strong>Isolasi Folder &amp; Node 16 (Tanpa Hoisting):</strong> Root{' '}
            <code>package.json</code> sengaja tidak memakai{' '}
            <code>workspaces</code> agar <code>apps/host-angular-12</code> (Node
            16 + Webpack 5) tidak bentrok dependensi dengan app React/Vue (Node
            22 / Bun).
          </li>
        </ul>

        <div className="mt-5 rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950">
          <div className="font-bold text-emerald-900">
            Kenapa di Lab Ini Terasa Mulus? (5 Jebakan yang Sudah Dihindari
            Sejak Awal)
          </div>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs text-emerald-900">
            <li>
              <strong>CORS sudah dibuka:</strong> <code>remote-react</code>{' '}
              memasang <code>preview.cors: true</code> dan di-build via{' '}
              <code>vite build &amp;&amp; vite preview</code>.
            </li>
            <li>
              <strong>Format ESM selaras:</strong> <code>build.target: &apos;esnext&apos;</code>{' '}
              memungkinkan native dynamic <code>import()</code> di semua browser
              modern tanpa plugin tambahan di Angular.
            </li>
            <li>
              <strong>Provider lengkap:</strong> <code>TooltipProvider</code>{' '}
              dan <code>BrowserRouter</code> sudah terpasang di{' '}
              <code>host-react</code> (dan di <code>mountAdapter</code> untuk
              Vue/Angular).
            </li>
            <li>
              <strong>Explicit version Radix:</strong> Sudah dicantumkan di{' '}
              <code>vite.config.js</code> sehingga tidak terkena crash resolusi{' '}
              <code>package.json</code> di <code>rolldown-vite</code>.
            </li>
            <li>
              <strong>Tidak ada auth backend / CSP ketat:</strong> Semua data
              bersifat mock di <code>localhost</code> tanpa interceptor{' '}
              <code>401</code> yang me-reload halaman.
            </li>
          </ol>
        </div>
      </section>

      {/* Section 3: Bedah Kode Kunci */}
      <section id="kode" className="rounded-lg border bg-white p-6 shadow-sm">
        <h3 className="text-lg font-bold text-slate-900">
          3. Bedah Kode Kunci (<code>host-react</code>)
        </h3>
        <p className="mt-1 text-sm text-slate-600">
          Konfigurasi federasi dan pola konsumsi komponen di{' '}
          <code>apps/host-react</code>:
        </p>
        <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-900 p-4 text-xs leading-relaxed text-slate-100">
          <code>{HOST_REACT_CODE}</code>
        </pre>
      </section>

      {/* Section 4: Katalog Error */}
      <section id="error" className="rounded-lg border bg-white p-6 shadow-sm">
        <h3 className="text-lg font-bold text-slate-900">
          4. Katalog Kemungkinan Error &amp; Troubleshooting
        </h3>
        <div className="mt-4 space-y-3">
          {ERRORS.map((err) => (
            <div
              key={err.title}
              className="rounded-lg border border-red-200 bg-red-50/60 p-4 text-sm"
            >
              <div className="font-semibold text-red-900">{err.title}</div>
              <pre className="mt-1.5 overflow-x-auto rounded bg-white p-2 text-xs text-red-700">
                {err.message}
              </pre>
              <p className="mt-2 text-xs text-slate-700">
                <strong>Penyebab:</strong> {err.cause}
              </p>
              <p className="mt-1 text-xs text-emerald-900">
                <strong>Solusi:</strong> {err.fix}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 5: Real Project & Production Reality Check */}
      <section
        id="production"
        className="rounded-lg border bg-white p-6 shadow-sm"
      >
        <h3 className="text-lg font-bold text-slate-900">
          5. Real Project &amp; Production Reality Check (Gap Lab vs Kantor)
        </h3>
        <div className="mt-4 space-y-4 text-sm text-slate-700">
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-4">
            <div className="font-semibold text-amber-950">
              1. CORS di Server Production (Nginx / CDN) &amp; 3. Cache Busting{' '}
              <code>remoteEntry.js</code>
            </div>
            <p className="mt-1 text-xs text-amber-900">
              Di production, <code>Access-Control-Allow-Origin</code> wajib
              menyebutkan domain host secara eksplisit (bukan <code>*</code>{' '}
              jika memakai credentials) dan menangani preflight{' '}
              <code>OPTIONS</code>. Selain itu, karena{' '}
              <code>remoteEntry.js</code> tidak memiliki hash nama file, file
              ini wajib diberi <code>Cache-Control: no-cache</code> agar deploy
              baru tidak menyebabkan 404 chunk lama.
            </p>
            <pre className="mt-2 overflow-x-auto rounded bg-slate-900 p-3 text-xs text-slate-100">
              <code>{NGINX_SNIPPET}</code>
            </pre>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-md border p-4">
              <div className="font-semibold text-slate-900">
                2. CSP &amp; HTTPS Mixed Content
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Whitelist domain remote di <code>script-src</code>,{' '}
                <code>connect-src</code>, dan <code>style-src</code>. Host HTTPS
                tidak bisa memuat remote HTTP (akan diblokir sebagai mixed
                content).
              </p>
            </div>
            <div className="rounded-md border p-4">
              <div className="font-semibold text-slate-900">
                4. Bentrok Auth, <code>sessionStorage</code>, &amp; Axios
                Interceptor
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Di proyek kantor, interceptor Axios remote memanggil{' '}
                <code>window.location.replace()</code> /{' '}
                <code>window.location.reload()</code>. Di host Angular/Vue, ini
                akan me-reload paksa seluruh aplikasi host. Solusi: kirim token
                &amp; callback <code>onUnauthorized</code> via props.
              </p>
            </div>
            <div className="rounded-md border p-4">
              <div className="font-semibold text-slate-900">
                5. Kebocoran Preflight Tailwind v4 &amp; Duplikasi DOM{' '}
                <code>id</code>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Rule global <code>:root</code>, <code>*</code>, dan{' '}
                <code>body</code> di <code>index.css</code> tetap bocor dan bisa
                mengganggu Angular Material (<code>mat-table</code>,{' '}
                <code>mat-dialog</code>, <code>mat-form-field</code>). Selain
                itu, banyak instance <code>DirectoryItemRow</code> membuat
                duplikasi <code>id=&quot;remote-react-root&quot;</code> yang
                membingungkan <code>getPortalContainer()</code>.
              </p>
            </div>
            <div className="rounded-md border p-4">
              <div className="font-semibold text-slate-900">
                6. Nested Remote &amp; Route-level Remote (
                <code>FeatureRoutes</code>)
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Remote yang memanggil remote lain berisiko menduplikasi instance
                React jika shared scope kosong. Sementara{' '}
                <code>FeatureRoutes</code> tidak direkomendasikan dipakai
                langsung di Angular/Vue tanpa isolasi{' '}
                <code>MemoryRouter</code> karena bentrok dengan router host.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 6: Checklist */}
      <section
        id="checklist"
        className="rounded-lg border bg-white p-6 shadow-sm"
      >
        <h3 className="text-lg font-bold text-slate-900">
          6. Checklist Kesiapan Sebelum Implementasi ke Real Project
        </h3>
        <div className="mt-4 grid gap-4 md:grid-cols-3 text-xs">
          <div className="rounded-md border p-4">
            <div className="font-bold text-slate-900">Tim Remote React</div>
            <ul className="mt-2 list-disc space-y-1.5 pl-4 text-slate-600">
              <li>
                Ekspos <code>./mountAdapter</code> dengan{' '}
                <code>{`{ update, unmount }`}</code>.
              </li>
              <li>
                Ganti scoping <code>#id</code> ke <code>.class</code> + portal
                berbasis <code>ref</code>.
              </li>
              <li>
                Matikan hard-redirect Axios pada mode embedded; terima{' '}
                <code>token</code> &amp; <code>onUnauthorized</code>.
              </li>
            </ul>
          </div>
          <div className="rounded-md border p-4">
            <div className="font-bold text-slate-900">
              Tim Host (React / Vue / Angular)
            </div>
            <ul className="mt-2 list-disc space-y-1.5 pl-4 text-slate-600">
              <li>Siapkan ErrorBoundary / fallback UI jika remote mati.</li>
              <li>
                Cache Promise loader remote &amp; pastikan <code>unmount()</code>{' '}
                selalu dipanggil.
              </li>
              <li>
                Uji regresi CSS pada halaman kompleks host setelah remote
                di-mount.
              </li>
            </ul>
          </div>
          <div className="rounded-md border p-4">
            <div className="font-bold text-slate-900">Tim DevOps / Infra</div>
            <ul className="mt-2 list-disc space-y-1.5 pl-4 text-slate-600">
              <li>
                Konfigurasi CORS eksplisit + preflight <code>OPTIONS</code> di
                Nginx/CDN.
              </li>
              <li>
                Set <code>Cache-Control: no-cache</code> khusus untuk{' '}
                <code>remoteEntry.js</code>.
              </li>
              <li>
                Pastikan HTTPS seragam &amp; whitelist domain remote pada CSP.
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  )
}

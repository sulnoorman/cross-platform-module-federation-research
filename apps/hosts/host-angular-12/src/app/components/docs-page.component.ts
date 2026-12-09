import { Component } from '@angular/core'

@Component({
  selector: 'app-docs-page',
  template: `
    <div class="docs-stack">
      <!-- Banner -->
      <section class="docs-card">
        <span class="docs-badge">
          <mat-icon class="docs-badge-icon">menu_book</mat-icon>
          Angular 12 Legacy (NgModule + Webpack 5 + Node 16)
        </span>
        <h2 class="docs-h1">
          Dokumentasi Teknis Module Federation (Host Angular 12)
        </h2>
        <p class="docs-lead">
          Panduan lengkap konsumsi remote React ESM dari Angular 12 tanpa
          mengubah <code>webpack.config.js</code> dan tanpa plugin Module
          Federation tambahan.
        </p>
        <div class="docs-toc">
          <a
            *ngFor="let s of sections"
            class="docs-toc-link"
            [href]="'#' + s.id"
          >
            {{ s.label }}
          </a>
        </div>
      </section>

      <!-- Section 1 -->
      <section id="arsitektur" class="docs-card">
        <h3 class="docs-h2">1. Arsitektur &amp; Flow Eksekusi</h3>
        <p class="docs-p">
          <code>host-angular-12</code> memakai Webpack 5 bawaan Angular CLI 12
          (<code>@angular-devkit/build-angular:browser</code>). Remote React ESM
          dimuat langsung oleh browser via dynamic <code>import()</code>, lalu
          dijembatani ke lifecycle Angular 12 melalui
          <code>&lt;app-react-wrapper&gt;</code> dan <code>NgZone</code>.
        </p>
        <div class="docs-flow-grid">
          <div *ngFor="let item of flowSteps" class="docs-flow-box">
            <div class="docs-flow-step">{{ item.step }}</div>
            <div class="docs-flow-title">{{ item.title }}</div>
            <p class="docs-flow-desc">{{ item.desc }}</p>
          </div>
        </div>
      </section>

      <!-- Section 2 -->
      <section id="konsep" class="docs-card">
        <h3 class="docs-h2">2. Kenapa Ada Ini &amp; Itu? (Bedah Konsep)</h3>
        <ul class="docs-list">
          <li>
            <strong><code>/* webpackIgnore: true */</code> + fallback <code>new Function</code>:</strong>
            Webpack 5 secara default akan mencegat <code>import(url)</code> dan
            gagal mencari file lokal. Komentar <code>webpackIgnore: true</code>
            (dengan <code>removeComments: false</code> di <code>tsconfig.json</code>)
            memerintahkan Webpack membiarkan browser mengeksekusi native ESM
            <code>import()</code>, dan <code>new Function</code> menjadi jaring pengaman.
          </li>
          <li>
            <strong><code>tsconfig.json</code> → <code>"module": "es2020"</code>:</strong>
            Jika masih <code>"commonjs"</code>, TypeScript mengubah dynamic
            <code>import()</code> menjadi <code>require()</code> yang pasti gagal
            di browser untuk URL HTTP eksternal.
          </li>
          <li>
            <strong><code>remote.init(&#123;&#125;)</code> + <code>remote.get('./mountAdapter')</code>:</strong>
            Inisialisasi container Module Federation dengan share scope kosong
            sehingga <code>remote-react</code> memakai bundle React
            <code>eager: true</code> miliknya sendiri.
          </li>
          <li>
            <strong><code>NgZone.run()</code> &amp; <code>rowPropsCache</code>:</strong>
            Callback klik dari React dibungkus <code>this.ngZone.run()</code>
            agar Zone.js segera me-render ulang tampilan Angular 12. Cache
            referensi <code>rowPropsCache</code> mencegah re-render React
            berlebihan saat siklus Zone.js berjalan.
          </li>
          <li>
            <strong><code>mountAdapter</code> + <code>&#123; update, unmount &#125;</code> &amp; Isolasi Node 16:</strong>
            Memungkinkan update props modal tanpa remount dan menjaga
            <code>apps/host-angular-12</code> terisolasi di Node 16 (tanpa
            workspace hoisting).
          </li>
        </ul>

        <div class="callout callout-success">
          <div class="callout-title">
            Kenapa di Lab Ini Terasa Mulus? (5 Jebakan yang Sudah Dihindari
            Sejak Awal)
          </div>
          <ol class="docs-ol">
            <li>
              <strong><code>module: "es2020"</code> &amp; <code>removeComments: false</code>:</strong>
              Dynamic <code>import()</code> tidak diubah menjadi <code>require()</code>
              dan <code>/* webpackIgnore: true */</code> tetap terbaca Webpack 5.
            </li>
            <li>
              <strong>Terminal memakai Node 16 (<code>nvm use 16</code>):</strong>
              Menghindari crash OpenSSL 3 (<code>ERR_OSSL_EVP_UNSUPPORTED</code>)
              pada Webpack 5 + Angular CLI 12.
            </li>
            <li>
              <strong>CORS preview aktif di port 5174:</strong>
              <code>remote-react</code> sudah di-build dan disajikan dengan
              <code>preview.cors: true</code>.
            </li>
            <li>
              <strong>Callback dibungkus <code>NgZone.run()</code>:</strong>
              Interaksi di dalam modal React langsung memperbarui counter &amp;
              chip <code>mat-icon</code> di Angular 12.
            </li>
            <li>
              <strong><code>mountAdapter</code> sudah membawa <code>TooltipProvider</code> &amp; anti double-wrapping:</strong>
              Komponen Radix tidak crash dan tidak terjadi nested
              <code>&lt;div id="remote-react-root"&gt;</code>.
            </li>
          </ol>
        </div>
      </section>

      <!-- Section 3 -->
      <section id="kode" class="docs-card">
        <h3 class="docs-h2">
          3. Bedah Kode Kunci (<code>host-angular-12</code>)
        </h3>
        <p class="docs-p">
          Potongan kode inti dari <code>RemoteReactLoaderService</code> dan
          <code>ReactWrapperComponent</code> (NgModule + Zone.js):
        </p>
        <pre class="docs-code"><code>{{ keyCode }}</code></pre>
      </section>

      <!-- Section 4 -->
      <section id="error" class="docs-card">
        <h3 class="docs-h2">4. Katalog Kemungkinan Error &amp; Troubleshooting</h3>
        <div class="docs-error-list">
          <div *ngFor="let err of errors" class="callout callout-error">
            <div class="callout-title">{{ err.title }}</div>
            <pre class="docs-error-msg">{{ err.message }}</pre>
            <p class="docs-small"><strong>Penyebab:</strong> {{ err.cause }}</p>
            <p class="docs-small docs-fix">
              <strong>Solusi:</strong> {{ err.fix }}
            </p>
          </div>
        </div>
      </section>

      <!-- Section 5 -->
      <section id="production" class="docs-card">
        <h3 class="docs-h2">
          5. Real Project &amp; Production Reality Check (Gap Lab vs Kantor)
        </h3>

        <div class="callout callout-warn">
          <div class="callout-title">
            1. CORS Production (Nginx/CDN) &amp; 3. Cache Busting
            <code>remoteEntry.js</code>
          </div>
          <p class="docs-small">
            Di production, server remote wajib mengirim header
            <code>Access-Control-Allow-Origin</code> secara eksplisit (bukan
            <code>*</code> jika pakai credentials), menangani preflight
            <code>OPTIONS</code>, dan mematikan cache khusus
            <code>remoteEntry.js</code> agar deploy baru tidak menimbulkan 404
            chunk lama.
          </p>
          <pre class="docs-code"><code>{{ nginxSnippet }}</code></pre>
        </div>

        <div class="docs-two-col">
          <div class="docs-subcard">
            <div class="docs-subcard-title">2. CSP &amp; HTTPS Mixed Content</div>
            <p class="docs-small">
              Whitelist domain remote React di <code>script-src</code>,
              <code>connect-src</code>, dan <code>style-src</code>. Host HTTPS
              tidak dapat memuat remote HTTP (diblokir sebagai mixed content).
            </p>
          </div>
          <div class="docs-subcard">
            <div class="docs-subcard-title">
              4. Bentrok Auth, <code>sessionStorage</code>, &amp; Axios
              Interceptor
            </div>
            <p class="docs-small">
              Interceptor Axios di proyek kantor memanggil
              <code>window.location.replace()</code> /
              <code>window.location.reload()</code> yang akan me-reload paksa
              seluruh aplikasi Angular 12. Kirim <code>token</code> &amp;
              callback <code>onUnauthorized</code> via props pada mode embedded.
            </p>
          </div>
          <div class="docs-subcard">
            <div class="docs-subcard-title">
              5. Kebocoran Preflight Tailwind v4 &amp; Duplikasi DOM
              <code>id</code>
            </div>
            <p class="docs-small">
              Rule global <code>:root</code>, <code>*</code>, dan
              <code>body</code> tetap bocor ke dokumen Angular 12 dan berisiko
              merusak <code>mat-table</code>, <code>mat-dialog</code>,
              <code>mat-form-field</code>, serta <code>mat-icon</code>. Selain
              itu, beberapa instance <code>DirectoryItemRow</code> membuat
              duplikasi <code>id="remote-react-root"</code> pada
              <code>getPortalContainer()</code>.
            </p>
          </div>
          <div class="docs-subcard">
            <div class="docs-subcard-title">
              6. Nested Remote &amp; Route-level Remote
              (<code>FeatureRoutes</code>)
            </div>
            <p class="docs-small">
              Nested remote berisiko menduplikasi instance React.
              <code>FeatureRoutes</code> tidak direkomendasikan dipakai langsung
              di dalam Angular Router tanpa isolasi <code>MemoryRouter</code>.
            </p>
          </div>
        </div>
      </section>

      <!-- Section 6 -->
      <section id="checklist" class="docs-card">
        <h3 class="docs-h2">
          6. Checklist Kesiapan Sebelum Implementasi ke Real Project
        </h3>
        <div class="docs-three-col">
          <div class="docs-subcard">
            <div class="docs-subcard-title">Tim Remote React</div>
            <ul class="docs-list-sm">
              <li>
                Ekspos <code>./mountAdapter</code> dengan
                <code>&#123; update, unmount &#125;</code>.
              </li>
              <li>
                Ganti scoping <code>#id</code> ke <code>.class</code> + portal
                berbasis <code>ref</code> dan batasi Preflight Tailwind.
              </li>
              <li>
                Terima <code>token</code> &amp; <code>onUnauthorized</code> via
                props (matikan hard-redirect Axios).
              </li>
            </ul>
          </div>
          <div class="docs-subcard">
            <div class="docs-subcard-title">Tim Host Angular 12</div>
            <ul class="docs-list-sm">
              <li>
                Pastikan <code>tsconfig.json</code> memakai
                <code>module: "es2020"</code> &amp;
                <code>removeComments: false</code>.
              </li>
              <li>
                Bungkus callback dengan <code>NgZone.run()</code> &amp; cache
                referensi props agar hemat siklus Zone.js.
              </li>
              <li>
                Uji visual komponen Angular Material (<code>mat-table</code>,
                <code>mat-dialog</code>, <code>mat-icon</code>) setelah remote
                dimuat.
              </li>
            </ul>
          </div>
          <div class="docs-subcard">
            <div class="docs-subcard-title">Tim DevOps / Infra</div>
            <ul class="docs-list-sm">
              <li>
                Atur CORS eksplisit + preflight <code>OPTIONS</code> di
                Nginx/CDN.
              </li>
              <li>
                Set <code>Cache-Control: no-cache</code> khusus
                <code>remoteEntry.js</code>.
              </li>
              <li>
                Pastikan HTTPS seragam &amp; whitelist domain remote di CSP.
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  `,
  styles: [
    `
      .docs-stack { display: flex; flex-direction: column; gap: 20px; }
      .docs-card { background: #fff; border: 1px solid #d1d5db; border-radius: 8px; padding: 20px 24px; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
      .docs-badge { display: inline-flex; align-items: center; gap: 6px; border-radius: 999px; background: #e8eaf6; color: #283593; border: 1px solid #c5cae9; padding: 4px 12px; font-size: 12px; font-weight: 600; }
      .docs-badge-icon { font-size: 16px; width: 16px; height: 16px; }
      .docs-h1 { margin: 10px 0 6px; font-size: 21px; font-weight: 700; color: #111827; }
      .docs-h2 { margin: 0 0 8px; font-size: 17px; font-weight: 700; color: #111827; }
      .docs-lead, .docs-p { margin: 4px 0 0; font-size: 14px; color: #4b5563; line-height: 1.55; }
      .docs-toc { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; padding-top: 14px; border-top: 1px solid #e5e7eb; }
      .docs-toc-link { font-size: 12px; font-weight: 500; color: #374151; background: #f9fafb; border: 1px solid #d1d5db; border-radius: 6px; padding: 5px 10px; text-decoration: none; }
      .docs-toc-link:hover { background: #f3f4f6; }
      .docs-flow-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin-top: 14px; }
      .docs-flow-box { border: 1px solid #e5e7eb; background: #f9fafb; border-radius: 6px; padding: 12px; font-size: 12px; }
      .docs-flow-step { font-weight: 700; color: #111827; }
      .docs-flow-title { font-weight: 600; color: #3f51b5; margin-top: 2px; }
      .docs-flow-desc { margin: 6px 0 0; color: #4b5563; line-height: 1.45; }
      .docs-list { margin: 10px 0 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; font-size: 14px; color: #374151; line-height: 1.55; }
      .docs-list-sm { margin: 8px 0 0; padding-left: 18px; display: flex; flex-direction: column; gap: 6px; font-size: 12px; color: #4b5563; line-height: 1.5; }
      .docs-ol { margin: 8px 0 0; padding-left: 20px; display: flex; flex-direction: column; gap: 6px; font-size: 12px; line-height: 1.5; }
      .callout { border-radius: 6px; padding: 14px 16px; margin-top: 14px; }
      .callout-title { font-weight: 700; font-size: 14px; }
      .callout-success { border: 1px solid #6ee7b7; background: #ecfdf5; color: #064e3b; }
      .callout-warn { border: 1px solid #fcd34d; background: #fffbeb; color: #78350f; }
      .callout-error { border: 1px solid #fecaca; background: #fef2f2; color: #7f1d1d; margin-top: 0; }
      .docs-code { margin: 10px 0 0; overflow-x: auto; border-radius: 6px; background: #111827; color: #f3f4f6; padding: 14px; font-size: 12px; line-height: 1.55; }
      .docs-code code { background: transparent; color: inherit; padding: 0; }
      .docs-error-list { display: flex; flex-direction: column; gap: 10px; margin-top: 12px; }
      .docs-error-msg { margin: 6px 0; overflow-x: auto; background: #fff; color: #b91c1c; padding: 8px; border-radius: 4px; font-size: 12px; }
      .docs-small { margin: 6px 0 0; font-size: 12px; color: #374151; line-height: 1.5; }
      .docs-fix { color: #065f46; }
      .docs-two-col { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px; margin-top: 12px; }
      .docs-three-col { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; margin-top: 12px; }
      .docs-subcard { border: 1px solid #e5e7eb; border-radius: 6px; padding: 14px; }
      .docs-subcard-title { font-weight: 700; font-size: 13px; color: #111827; }
    `,
  ],
})
export class DocsPageComponent {
  readonly sections = [
    { id: 'arsitektur', label: '1. Arsitektur & Flow' },
    { id: 'konsep', label: '2. Kenapa Ada Ini & Itu?' },
    { id: 'kode', label: '3. Bedah Kode Kunci' },
    { id: 'error', label: '4. Katalog Error' },
    { id: 'production', label: '5. Production Reality Check' },
    { id: 'checklist', label: '6. Checklist Kesiapan' },
  ]

  readonly flowSteps = [
    {
      step: 'Step 1',
      title: 'webpackIgnore ESM',
      desc: 'RemoteReactLoaderService memuat http://localhost:5174/assets/remoteEntry.js via import(/* webpackIgnore: true */ url).',
    },
    {
      step: 'Step 2',
      title: 'init({}) & get()',
      desc: 'Inisialisasi container & cache Promise ./mountAdapter (1x fetch saja).',
    },
    {
      step: 'Step 3',
      title: 'ngAfterViewInit',
      desc: 'mountReactComponent me-render React root di luar NgZone ke ViewChild <div>.',
    },
    {
      step: 'Step 4',
      title: 'ngOnChanges → update()',
      desc: 'Setiap perubahan props meneruskan referensi baru ke instance.update().',
    },
    {
      step: 'Step 5',
      title: 'NgZone.run() & Destroy',
      desc: 'Klik di React masuk kembali ke Zone.js; ngOnDestroy memanggil instance.unmount().',
    },
  ]

  readonly keyCode = `// 1. RemoteReactLoaderService — Native ESM import yang aman dari Webpack 5
async function importRemoteEsm(url: string) {
  try {
    // Primary: webpackIgnore: true (butuh removeComments: false & module: es2020 di tsconfig)
    return await import(/* webpackIgnore: true */ url)
  } catch {
    // Fallback: bypass total jika bundler tetap mencegat
    const nativeImport = new Function('u', 'return import(u)')
    return nativeImport(url)
  }
}

// 2. ReactWrapperComponent (NgModule) — Lifecycle + NgZone callback bridge
async ngAfterViewInit() {
  const mountReactComponent = await this.loader.loadMountAdapter()
  if (this.isDestroyed) return
  const wrappedProps = this.wrapCallbacksWithZone(this.props)
  this.ngZone.runOutsideAngular(() => {
    this.mountedInstance = mountReactComponent(this.containerRef.nativeElement, this.componentName, wrappedProps)
  })
}

private wrapCallbacksWithZone(rawProps: Record<string, unknown>) {
  const wrapped: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(rawProps || {})) {
    wrapped[key] = typeof value === 'function'
      ? (...args: unknown[]) => this.ngZone.run(() => (value as (...a: unknown[]) => unknown)(...args))
      : value
  }
  return wrapped
}`

  readonly nginxSnippet = `location = /assets/remoteEntry.js {
    add_header 'Cache-Control' 'no-cache, no-store, must-revalidate' always;
    add_header 'Access-Control-Allow-Origin' 'https://portal-ng12.company.tld' always;
}

location /assets/ {
    add_header 'Access-Control-Allow-Origin' 'https://portal-ng12.company.tld' always;
    add_header 'Access-Control-Allow-Methods' 'GET, OPTIONS' always;
    add_header 'Access-Control-Allow-Headers' 'Origin, Content-Type, Accept, Authorization' always;
    if ($request_method = 'OPTIONS') { return 204; }
    try_files $uri =404;
}`

  readonly errors = [
    {
      title: '1. Bundler Mencegat import(url) (Module not found / Critical dependency)',
      message:
        "Warning: Critical dependency: the request of a dependency is an expression / Error: Cannot find module 'http://localhost:5174/assets/remoteEntry.js'",
      cause:
        'Lupa menambahkan /* webpackIgnore: true */, "removeComments": true menghapus komentar sebelum dibaca Webpack, atau tsconfig masih memakai "module": "commonjs".',
      fix: 'Set "module": "es2020" dan "removeComments": false di tsconfig.json, serta gunakan /* webpackIgnore: true */ dengan fallback new Function.',
    },
    {
      title: '2. Failed to fetch dynamically imported module / CORS Error',
      message:
        'TypeError: Failed to fetch dynamically imported module: http://localhost:5174/assets/remoteEntry.js (blocked by CORS policy)',
      cause:
        'remote-react belum di-build (memakai vite dev bukan vite build && vite preview), port 5174 mati, atau CORS belum aktif.',
      fix: 'Jalankan bun run dev:remote-react dengan preview.cors: true. Di production, tambahkan header CORS di Nginx/CDN.',
    },
    {
      title: '3. UI Angular 12 Membeku / Tidak Ter-update Setelah Klik Tombol di React',
      message:
        'Callback terpanggil, tetapi counter Item Terpilih / chip mat-icon tidak berubah sampai user klik area lain.',
      cause:
        'Klik di dalam React berjalan di luar Angular Zone sehingga Zone.js tidak menjalankan change detection.',
      fix: 'Bungkus seluruh callback props dengan this.ngZone.run(...) di ReactWrapperComponent.',
    },
    {
      title: '4. Crash Radix Tooltip / Missing Context Provider',
      message: 'Error: `Tooltip` must be used within `TooltipProvider`',
      cause:
        'DirectoryItemRow memakai Radix <Tooltip> tanpa <TooltipProvider> di dalamnya.',
      fix: 'Pastikan mountAdapter membungkus komponen dengan <TooltipPrimitive.Provider> + <RemoteProvider>.',
    },
    {
      title: '5. Memory Leak atau Props Modal Tidak Berubah',
      message:
        'Modal tetap tertutup saat isModalOpen = true, atau portal/listener menumpuk saat komponen di-destroy.',
      cause:
        'Memutasi modalProps secara in-place (sehingga ngOnChanges tidak terpicu), lupa memanggil instance.update(), atau lupa memanggil instance.unmount() di ngOnDestroy.',
      fix: 'Buat objek modalProps baru setiap state berubah, panggil instance.update() di ngOnChanges, dan instance.unmount() di ngOnDestroy.',
    },
    {
      title: '6. Khusus Angular 12: ERR_OSSL_EVP_UNSUPPORTED / Gagal Install Dependency',
      message:
        "Error: error:0308010C:digital envelope routines::unsupported (code: 'ERR_OSSL_EVP_UNSUPPORTED')",
      cause:
        'Terminal aktif menjalankan Node 18/20/22 (OpenSSL 3) alih-alih Node 16 saat menjalankan Angular CLI 12 + Webpack 5.',
      fix: 'Jalankan nvm use 16 (pastikan node -v adalah v16.x) sebelum npm install dan npm run dev di apps/host-angular-12.',
    },
  ]
}

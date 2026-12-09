import { Component } from '@angular/core'

@Component({
  selector: 'app-docs-page',
  standalone: true,
  template: `
    <div class="docs-stack">
      <!-- Banner -->
      <section class="docs-card">
        <span class="docs-badge">Angular 19 Standalone + esbuild (Tanpa Plugin MF)</span>
        <h2 class="docs-h1">Dokumentasi Teknis Module Federation (Host Angular 19)</h2>
        <p class="docs-lead">
          Panduan lengkap cara memuat remote React ESM langsung dari Angular 19
          menggunakan <code>import(/* &#64;vite-ignore */ url)</code>,
          <code>RemoteReactLoaderService</code>, dan <code>&lt;app-react-wrapper&gt;</code>.
        </p>
        <div class="docs-toc">
          @for (s of sections; track s.id) {
            <a class="docs-toc-link" [href]="'#' + s.id">{{ s.label }}</a>
          }
        </div>
      </section>

      <!-- Section 1 -->
      <section id="arsitektur" class="docs-card">
        <h3 class="docs-h2">1. Arsitektur &amp; Flow Eksekusi</h3>
        <p class="docs-p">
          <code>host-angular-latest</code> tidak memakai plugin Module Federation.
          Service loader memuat <code>remoteEntry.js</code> sebagai native ES Module,
          menginisialisasi container dengan share scope kosong, lalu me-mount
          komponen React via <code>mountAdapter</code>.
        </p>
        <div class="docs-flow-grid">
          @for (item of flowSteps; track item.step) {
            <div class="docs-flow-box">
              <div class="docs-flow-step">{{ item.step }}</div>
              <div class="docs-flow-title">{{ item.title }}</div>
              <p class="docs-flow-desc">{{ item.desc }}</p>
            </div>
          }
        </div>
      </section>

      <!-- Section 2 -->
      <section id="konsep" class="docs-card">
        <h3 class="docs-h2">2. Kenapa Ada Ini &amp; Itu? (Bedah Konsep)</h3>
        <ul class="docs-list">
          <li>
            <strong><code>import(/* &#64;vite-ignore */ url)</code>:</strong>
            Angular 19 memakai dev server berbasis Vite di balik <code>&#64;angular/build:application</code>.
            Tanpa komentar <code>&#64;vite-ignore</code>, Vite mencoba me-resolve URL
            eksternal <code>http://localhost:5174/...</code> sebagai file lokal dan gagal.
          </li>
          <li>
            <strong><code>remote.init(&#123;&#125;)</code> + <code>remote.get('./mountAdapter')</code>:</strong>
            Kontrak standar Module Federation container. Karena host Angular tidak
            menyediakan React, share scope diisi objek kosong <code>&#123;&#125;</code>
            sehingga remote otomatis memakai bundle React <code>eager: true</code> miliknya sendiri.
          </li>
          <li>
            <strong><code>NgZone.run()</code> &amp; <code>runOutsideAngular()</code>:</strong>
            Callback dari React dibungkus <code>ngZone.run()</code> agar klik tombol
            di React langsung memperbarui Signals/UI Angular, sementara proses render
            React dijalankan <code>runOutsideAngular()</code> agar event internal React
            tidak memicu change detection berlebihan.
          </li>
          <li>
            <strong><code>mountAdapter</code> + <code>&#123; update, unmount &#125;</code>:</strong>
            Menjembatani lifecycle <code>ngAfterViewInit</code>, <code>ngOnChanges</code>,
            dan <code>ngOnDestroy</code> tanpa me-remount React root setiap props berubah.
          </li>
          <li>
            <strong><code>tsconfig</code> <code>module: "ES2022"</code> &amp; Isolasi Node 16:</strong>
            Menjaga native dynamic <code>import()</code> tetap utuh di output JS, sementara
            tanpa workspace hoisting di root, Angular 19 (Node 22/Bun) tidak bentrok dengan Angular 12 (Node 16).
          </li>
        </ul>

        <div class="callout callout-success">
          <div class="callout-title">
            Kenapa di Lab Ini Terasa Mulus? (5 Jebakan yang Sudah Dihindari Sejak Awal)
          </div>
          <ol class="docs-ol">
            <li><strong><code>/* &#64;vite-ignore */</code> terpasang:</strong> Dev server Vite milik Angular tidak mencegat URL remote.</li>
            <li><strong>CORS preview aktif:</strong> <code>remote-react</code> berjalan di <code>vite preview</code> dengan <code>cors: true</code>.</li>
            <li><strong>Callback dibungkus <code>NgZone.run()</code>:</strong> Klik tombol Simpan/Hapus di React langsung memicu update UI Angular.</li>
            <li><strong>Promise loader di-cache:</strong> 5 instance <code>DirectoryItemRow</code> hanya melakukan 1x fetch <code>remoteEntry.js</code>.</li>
            <li><strong>Provider lengkap di <code>mountAdapter</code>:</strong> <code>TooltipProvider</code> &amp; <code>RemoteProvider</code> (anti double-wrapping) sudah terpasang otomatis.</li>
          </ol>
        </div>
      </section>

      <!-- Section 3 -->
      <section id="kode" class="docs-card">
        <h3 class="docs-h2">3. Bedah Kode Kunci (<code>host-angular-latest</code>)</h3>
        <p class="docs-p">
          Potongan kode inti dari <code>RemoteReactLoaderService</code> dan
          <code>ReactWrapperComponent</code>:
        </p>
        <pre class="docs-code"><code>{{ keyCode }}</code></pre>
      </section>

      <!-- Section 4 -->
      <section id="error" class="docs-card">
        <h3 class="docs-h2">4. Katalog Kemungkinan Error &amp; Troubleshooting</h3>
        <div class="docs-error-list">
          @for (err of errors; track err.title) {
            <div class="callout callout-error">
              <div class="callout-title">{{ err.title }}</div>
              <pre class="docs-error-msg">{{ err.message }}</pre>
              <p class="docs-small"><strong>Penyebab:</strong> {{ err.cause }}</p>
              <p class="docs-small docs-fix"><strong>Solusi:</strong> {{ err.fix }}</p>
            </div>
          }
        </div>
      </section>

      <!-- Section 5 -->
      <section id="production" class="docs-card">
        <h3 class="docs-h2">5. Real Project &amp; Production Reality Check (Gap Lab vs Kantor)</h3>

        <div class="callout callout-warn">
          <div class="callout-title">
            1. CORS Production (Nginx/CDN) &amp; 3. Cache Busting <code>remoteEntry.js</code>
          </div>
          <p class="docs-small">
            Di production, header <code>Access-Control-Allow-Origin</code> wajib eksplisit
            (bukan <code>*</code> jika pakai credentials), tangani preflight <code>OPTIONS</code>,
            dan matikan cache khusus <code>remoteEntry.js</code> agar deploy baru tidak menimbulkan 404 chunk lama.
          </p>
          <pre class="docs-code"><code>{{ nginxSnippet }}</code></pre>
        </div>

        <div class="docs-two-col">
          <div class="docs-subcard">
            <div class="docs-subcard-title">2. CSP &amp; HTTPS Mixed Content</div>
            <p class="docs-small">
              Domain remote React wajib masuk whitelist <code>script-src</code>,
              <code>connect-src</code>, dan <code>style-src</code>. Host HTTPS tidak bisa memuat remote HTTP.
            </p>
          </div>
          <div class="docs-subcard">
            <div class="docs-subcard-title">4. Bentrok Auth, <code>sessionStorage</code>, &amp; Axios Interceptor</div>
            <p class="docs-small">
              Interceptor Axios di proyek kantor memanggil <code>window.location.replace()</code> /
              <code>window.location.reload()</code> yang akan me-reload paksa seluruh aplikasi Angular.
              Kirim <code>token</code> dan callback <code>onUnauthorized</code> via props pada mode embedded.
            </p>
          </div>
          <div class="docs-subcard">
            <div class="docs-subcard-title">5. Kebocoran Preflight Tailwind v4 &amp; Duplikasi DOM <code>id</code></div>
            <p class="docs-small">
              Rule global <code>:root</code>, <code>*</code>, dan <code>body</code> tetap bocor dan berisiko
              mengganggu Angular Material (<code>mat-table</code>, <code>mat-dialog</code>, <code>mat-form-field</code>).
              Selain itu, banyak instance <code>DirectoryItemRow</code> membuat duplikasi <code>id="remote-react-root"</code>.
            </p>
          </div>
          <div class="docs-subcard">
            <div class="docs-subcard-title">6. Nested Remote &amp; Route-level Remote (<code>FeatureRoutes</code>)</div>
            <p class="docs-small">
              Nested remote berisiko menduplikasi instance React jika shared scope kosong.
              <code>FeatureRoutes</code> tidak direkomendasikan dipakai langsung di Angular Router tanpa isolasi <code>MemoryRouter</code>.
            </p>
          </div>
        </div>
      </section>

      <!-- Section 6 -->
      <section id="checklist" class="docs-card">
        <h3 class="docs-h2">6. Checklist Kesiapan Sebelum Implementasi ke Real Project</h3>
        <div class="docs-three-col">
          <div class="docs-subcard">
            <div class="docs-subcard-title">Tim Remote React</div>
            <ul class="docs-list-sm">
              <li>Ekspos <code>./mountAdapter</code> dengan <code>&#123; update, unmount &#125;</code>.</li>
              <li>Ubah prefix <code>#id</code> ke <code>.class</code> + portal container berbasis <code>ref</code>.</li>
              <li>Terima <code>token</code> &amp; <code>onUnauthorized</code> via props (matikan hard-reload).</li>
            </ul>
          </div>
          <div class="docs-subcard">
            <div class="docs-subcard-title">Tim Host Angular</div>
            <ul class="docs-list-sm">
              <li>Cache Promise loader di singleton service &amp; reset cache saat error.</li>
              <li>Bungkus seluruh callback props dengan <code>NgZone.run()</code>.</li>
              <li>Uji regresi CSS pada komponen Angular Material setelah remote dimuat.</li>
            </ul>
          </div>
          <div class="docs-subcard">
            <div class="docs-subcard-title">Tim DevOps / Infra</div>
            <ul class="docs-list-sm">
              <li>Konfigurasi CORS eksplisit + preflight <code>OPTIONS</code> di Nginx/CDN.</li>
              <li>Set <code>Cache-Control: no-cache</code> khusus <code>remoteEntry.js</code>.</li>
              <li>Pastikan HTTPS seragam &amp; whitelist domain remote di CSP.</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  `,
  styles: [
    `
      .docs-stack { display: flex; flex-direction: column; gap: 1.5rem; }
      .docs-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 0.5rem; padding: 1.5rem; box-shadow: 0 1px 2px rgba(0,0,0,0.04); }
      .docs-badge { display: inline-block; border-radius: 9999px; background: #fee2e2; color: #991b1b; padding: 0.2rem 0.75rem; font-size: 0.75rem; font-weight: 600; }
      .docs-h1 { margin: 0.5rem 0 0.25rem; font-size: 1.4rem; font-weight: 700; color: #0f172a; }
      .docs-h2 { margin: 0 0 0.5rem; font-size: 1.1rem; font-weight: 700; color: #0f172a; }
      .docs-lead, .docs-p { margin: 0.25rem 0 0; font-size: 0.875rem; color: #475569; line-height: 1.6; }
      .docs-toc { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 1rem; padding-top: 1rem; border-top: 1px solid #e2e8f0; }
      .docs-toc-link { font-size: 0.75rem; font-weight: 500; color: #334155; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 0.375rem; padding: 0.3rem 0.65rem; text-decoration: none; }
      .docs-toc-link:hover { background: #f1f5f9; }
      .docs-flow-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 0.75rem; margin-top: 1rem; }
      .docs-flow-box { border: 1px solid #e2e8f0; background: #f8fafc; border-radius: 0.375rem; padding: 0.75rem; font-size: 0.75rem; }
      .docs-flow-step { font-weight: 700; color: #0f172a; }
      .docs-flow-title { font-weight: 600; color: #b91c1c; margin-top: 0.15rem; }
      .docs-flow-desc { margin: 0.35rem 0 0; color: #475569; line-height: 1.45; }
      .docs-list { margin: 0.75rem 0 0; padding-left: 1.25rem; display: flex; flex-direction: column; gap: 0.5rem; font-size: 0.875rem; color: #334155; line-height: 1.55; }
      .docs-list-sm { margin: 0.5rem 0 0; padding-left: 1.1rem; display: flex; flex-direction: column; gap: 0.35rem; font-size: 0.75rem; color: #475569; line-height: 1.5; }
      .docs-ol { margin: 0.5rem 0 0; padding-left: 1.25rem; display: flex; flex-direction: column; gap: 0.35rem; font-size: 0.75rem; line-height: 1.5; }
      .callout { border-radius: 0.5rem; padding: 1rem; margin-top: 1rem; }
      .callout-title { font-weight: 700; font-size: 0.875rem; }
      .callout-success { border: 1px solid #6ee7b7; background: #ecfdf5; color: #064e3b; }
      .callout-warn { border: 1px solid #fcd34d; background: #fffbeb; color: #78350f; }
      .callout-error { border: 1px solid #fecaca; background: #fef2f2; color: #7f1d1d; margin-top: 0; }
      .docs-code { margin: 0.75rem 0 0; overflow-x: auto; border-radius: 0.5rem; background: #0f172a; color: #f1f5f9; padding: 1rem; font-size: 0.75rem; line-height: 1.55; }
      .docs-code code { background: transparent; color: inherit; padding: 0; }
      .docs-error-list { display: flex; flex-direction: column; gap: 0.75rem; margin-top: 1rem; }
      .docs-error-msg { margin: 0.4rem 0; overflow-x: auto; background: #fff; color: #b91c1c; padding: 0.5rem; border-radius: 0.25rem; font-size: 0.75rem; }
      .docs-small { margin: 0.35rem 0 0; font-size: 0.75rem; color: #334155; line-height: 1.5; }
      .docs-fix { color: #065f46; }
      .docs-two-col { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 0.75rem; margin-top: 1rem; }
      .docs-three-col { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.75rem; margin-top: 1rem; }
      .docs-subcard { border: 1px solid #e2e8f0; border-radius: 0.375rem; padding: 0.9rem; }
      .docs-subcard-title { font-weight: 700; font-size: 0.8rem; color: #0f172a; }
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
      title: 'Dynamic ESM import',
      desc: 'RemoteReactLoaderService memuat http://localhost:5174/assets/remoteEntry.js dengan /* @vite-ignore */.',
    },
    {
      step: 'Step 2',
      title: 'init({}) & get()',
      desc: 'Container diinisialisasi & ./mountAdapter di-cache sebagai Promise singleton.',
    },
    {
      step: 'Step 3',
      title: 'ngAfterViewInit',
      desc: 'mountReactComponent me-render React root di luar NgZone ke ViewChild <div>.',
    },
    {
      step: 'Step 4',
      title: 'ngOnChanges → update()',
      desc: 'Perubahan Signal/Input props meneruskan object baru ke instance.update().',
    },
    {
      step: 'Step 5',
      title: 'NgZone.run() & Destroy',
      desc: 'Klik di React masuk kembali ke NgZone; ngOnDestroy memanggil instance.unmount().',
    },
  ]

  readonly keyCode = `// 1. RemoteReactLoaderService — Native ESM loader + caching (tanpa plugin MF)
const remote = await import(/* @vite-ignore */ REMOTE_ENTRY_URL) // Cegah Vite dev server mencegat URL
await remote.init({})                                            // Share scope kosong -> remote pakai React eager
const factory = await remote.get('./mountAdapter')               // Ambil factory module ./mountAdapter
const adapterModule = factory()

// 2. ReactWrapperComponent — Lifecycle bridge + NgZone callback wrapping
async ngAfterViewInit() {
  const mountReactComponent = await this.loader.loadMountAdapter()
  if (this.isDestroyed) return                                   // Guard unmount dini
  const wrappedProps = this.wrapCallbacksWithZone(this.props)
  this.ngZone.runOutsideAngular(() => {
    this.mountedInstance = mountReactComponent(this.containerRef.nativeElement, this.componentName, wrappedProps)
  })
}

ngOnChanges(changes: SimpleChanges) {
  if (changes['props'] && this.mountedInstance) {
    this.mountedInstance.update(this.wrapCallbacksWithZone(this.props))
  }
}

ngOnDestroy() {
  this.isDestroyed = true
  this.mountedInstance?.unmount()
}`

  readonly nginxSnippet = `location = /assets/remoteEntry.js {
    add_header 'Cache-Control' 'no-cache, no-store, must-revalidate' always;
    add_header 'Access-Control-Allow-Origin' 'https://portal-angular.company.tld' always;
}

location /assets/ {
    add_header 'Access-Control-Allow-Origin' 'https://portal-angular.company.tld' always;
    add_header 'Access-Control-Allow-Methods' 'GET, OPTIONS' always;
    add_header 'Access-Control-Allow-Headers' 'Origin, Content-Type, Accept, Authorization' always;
    if ($request_method = 'OPTIONS') { return 204; }
    try_files $uri =404;
}`

  readonly errors = [
    {
      title: '1. Bundler Mencegat import(url) (Module not found / Critical dependency)',
      message:
        'Failed to resolve import "http://localhost:5174/assets/remoteEntry.js" / Critical dependency: the request of a dependency is an expression',
      cause:
        'Lupa menambahkan komentar /* @vite-ignore */ (di Angular 19 esbuild/Vite) atau /* webpackIgnore: true */ (di Angular 12 Webpack), atau tsconfig masih memakai "module": "commonjs".',
      fix: 'Pastikan tsconfig.json memakai "module": "ES2022" / "es2020" dan tambahkan /* @vite-ignore */ di Angular 19 (atau /* webpackIgnore: true */ + fallback new Function di Angular 12).',
    },
    {
      title: '2. Failed to fetch dynamically imported module / CORS Error',
      message:
        'TypeError: Failed to fetch dynamically imported module: http://localhost:5174/assets/remoteEntry.js (blocked by CORS policy)',
      cause:
        'remote-react belum di-build (dijalankan dengan vite dev alih-alih vite build && vite preview), port 5174 mati, atau CORS belum aktif.',
      fix: 'Jalankan bun run dev:remote-react dengan preview.cors: true. Di production, tambahkan header Access-Control-Allow-Origin di Nginx/CDN.',
    },
    {
      title: '3. UI Angular Membeku / Tidak Ter-update Setelah Klik Tombol di React',
      message:
        'Callback terpanggil di console, namun counter / daftar item / modal di Angular tidak berubah sampai user klik area lain.',
      cause:
        'Event klik di dalam React tree berjalan di luar Angular Zone (outside NgZone) sehingga change detection tidak terpicu.',
      fix: 'Bungkus setiap function prop dengan this.ngZone.run(() => fn(...args)) di dalam ReactWrapperComponent.',
    },
    {
      title: '4. Crash Radix Tooltip / Missing Context Provider',
      message: 'Error: `Tooltip` must be used within `TooltipProvider`',
      cause:
        'DirectoryItemRow memakai Radix <Tooltip> tanpa <TooltipProvider> internal karena mengasumsikan host adalah React.',
      fix: 'Pastikan mountAdapter membungkus komponen dengan <TooltipPrimitive.Provider> + <RemoteProvider>.',
    },
    {
      title: '5. Memory Leak atau Props Modal Tidak Berubah',
      message:
        'Modal tidak mau terbuka saat signal berubah, atau DOM portal menumpuk saat komponen Angular di-destroy.',
      cause:
        'Lupa memanggil instance.update(nextProps) di ngOnChanges, memutasi objek props secara in-place, atau lupa memanggil instance.unmount() di ngOnDestroy.',
      fix: 'Gunakan computed() Signal untuk menghasilkan objek props baru, panggil instance.update() di ngOnChanges, dan instance.unmount() di ngOnDestroy.',
    },
    {
      title: '6. Khusus Angular 12: ERR_OSSL_EVP_UNSUPPORTED / Gagal Install',
      message:
        "Error: error:0308010C:digital envelope routines::unsupported (code: 'ERR_OSSL_EVP_UNSUPPORTED')",
      cause:
        'Terminal aktif masih memakai Node 18/20/22 saat menjalankan Angular CLI 12 + Webpack 5.',
      fix: 'Jalankan nvm use 16 sebelum npm install / npm run dev di apps/host-angular-12, dan hindari workspace hoisting di root.',
    },
  ]
}

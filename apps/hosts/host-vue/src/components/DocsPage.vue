<script setup>
const sections = [
  { id: 'arsitektur', label: '1. Arsitektur & Flow' },
  { id: 'konsep', label: '2. Kenapa Ada Ini & Itu?' },
  { id: 'kode', label: '3. Bedah Kode Kunci' },
  { id: 'error', label: '4. Katalog Error' },
  { id: 'production', label: '5. Production Reality Check' },
  { id: 'checklist', label: '6. Checklist Kesiapan' },
]

const flowSteps = [
  {
    step: 'Step 1',
    title: 'remoteEntry.js',
    desc: 'Vite MF di Vue 3 memuat manifest ESM dari http://localhost:5174/assets/remoteEntry.js.',
  },
  {
    step: 'Step 2',
    title: 'import(mountAdapter)',
    desc: 'ReactRemoteWrapper memuat remoteReact/mountAdapter saat onMounted.',
  },
  {
    step: 'Step 3',
    title: 'createRoot()',
    desc: 'mountReactComponent me-render komponen React (dibungkus TooltipProvider + RemoteProvider) ke DOM ref Vue.',
  },
  {
    step: 'Step 4',
    title: 'watch() → update()',
    desc: 'Perubahan ref/computed Vue memanggil instance.update(nextProps) tanpa remount.',
  },
  {
    step: 'Step 5',
    title: 'Callback & Unmount',
    desc: 'Klik di React langsung mengubah ref Vue; onBeforeUnmount memanggil instance.unmount().',
  },
]

const vueWrapperCode = `// 1. apps/host-vue/vite.config.js — Registrasi remote React di host Vue 3
federation({
  name: 'hostVue',
  remotes: {
    remoteReact: 'http://localhost:5174/assets/remoteEntry.js',
  },
  shared: {}, // Host Vue tidak berbagi React — remote memakai fallback bundle eager-nya sendiri
})

// 2. apps/host-vue/src/components/ReactRemoteWrapper.vue
onMounted(async () => {
  // Dynamic import di-resolve oleh @originjs/vite-plugin-federation
  const adapterModule = await import('remoteReact/mountAdapter')
  if (isDestroyed || !containerRef.value) return // Guard jika unmount sebelum fetch selesai

  const mountFn = adapterModule.mountReactComponent || adapterModule.default
  mountedInstance = mountFn(containerRef.value, props.componentName, props.componentProps)
})

// Sinkronisasi reaktif: setiap props Vue berubah, update React root tanpa remount
watch(
  () => props.componentProps,
  (nextProps) => {
    mountedInstance?.update(nextProps)
  },
  { deep: true }
)

// Wajib cleanup agar tidak ada memory leak DOM/portal/event listener React
onBeforeUnmount(() => {
  isDestroyed = true
  mountedInstance?.unmount()
  mountedInstance = null
})`

const nginxSnippet = `location = /assets/remoteEntry.js {
    # WAJIB no-cache agar host Vue selalu mendapat manifest chunk hash terbaru
    add_header 'Cache-Control' 'no-cache, no-store, must-revalidate' always;
    add_header 'Access-Control-Allow-Origin' 'https://portal-vue.company.tld' always;
}

location /assets/ {
    add_header 'Access-Control-Allow-Origin' 'https://portal-vue.company.tld' always;
    add_header 'Access-Control-Allow-Methods' 'GET, OPTIONS' always;
    add_header 'Access-Control-Allow-Headers' 'Origin, Content-Type, Accept, Authorization' always;
    if ($request_method = 'OPTIONS') { return 204; }
    try_files $uri =404;
}`

const errors = [
  {
    title: '1. Bundler Mencegat import(url) (Module not found / Critical dependency)',
    message:
      'Failed to resolve import "http://localhost:5174/assets/remoteEntry.js" / Critical dependency: the request of a dependency is an expression',
    cause:
      'Terjadi jika memuat URL remote secara manual tanpa plugin MF dan lupa /* @vite-ignore */ (Vite) atau /* webpackIgnore: true */ (Webpack), atau tsconfig memakai "module": "commonjs".',
    fix: 'Di host-vue, gunakan plugin federation di vite.config.js (atau sertakan /* @vite-ignore */ jika memakai native dynamic import manual).',
  },
  {
    title: '2. Failed to fetch dynamically imported module / CORS Error',
    message:
      'TypeError: Failed to fetch dynamically imported module: http://localhost:5174/assets/remoteEntry.js (blocked by CORS policy)',
    cause:
      'remote-react belum di-build (memakai vite dev alih-alih vite build && vite preview), port 5174 mati, atau CORS belum aktif.',
    fix: 'Jalankan bun run dev:remote-react (vite build && vite preview --port 5174) dengan preview.cors: true. Di production, atur CORS di Nginx/CDN.',
  },
  {
    title: '3. UI Angular Membeku Setelah Klik Tombol di React (Catatan Lintas Host)',
    message:
      'State berubah di memori tetapi tampilan host Angular tidak ter-update sampai ada interaksi lain.',
    cause:
      'Di Vue 3, sistem Proxy reactivity otomatis mendeteksi mutasi ref dari callback React. Namun di Angular (Zone.js), callback React berjalan outside NgZone sehingga wajib dibungkus ngZone.run(...).',
    fix: 'Di Vue cukup update ref secara normal; di Angular bungkus seluruh callback props dengan ngZone.run(...).',
  },
  {
    title: '4. Crash Radix Tooltip / Missing Context Provider',
    message: 'Error: `Tooltip` must be used within `TooltipProvider`',
    cause:
      'DirectoryItemRow menggunakan Radix <Tooltip> tanpa <TooltipProvider> di dalamnya. Karena host Vue tidak punya React Context provider, komponen akan crash jika di-mount langsung tanpa mountAdapter.',
    fix: 'Pastikan mountAdapter membungkus komponen dengan <TooltipPrimitive.Provider> + <RemoteProvider>.',
  },
  {
    title: '5. Memory Leak atau Props Modal Tidak Berubah',
    message:
      'Modal tetap tertutup meski isModalOpen.value = true, atau DOM portal menumpuk saat navigasi.',
    cause:
      'Lupa memasang watch(..., { deep: true }) yang memanggil instance.update(nextProps), atau lupa memanggil instance.unmount() di onBeforeUnmount.',
    fix: 'Gunakan computed() untuk modalProps, pantau via watch(..., { deep: true }), dan selalu panggil instance.unmount() di onBeforeUnmount.',
  },
  {
    title: '6. Khusus Angular 12: ERR_OSSL_EVP_UNSUPPORTED / Gagal Install',
    message:
      "Error: error:0308010C:digital envelope routines::unsupported (code: 'ERR_OSSL_EVP_UNSUPPORTED')",
    cause:
      'Menjalankan Angular CLI 12 + Webpack 5 di terminal Node 18/20/22 alih-alih Node 16.',
    fix: 'Gunakan nvm use 16 khusus saat bekerja di apps/host-angular-12 dan jaga agar root tidak memakai workspace hoisting.',
  },
]
</script>

<template>
  <div class="space-y-6">
    <!-- Banner -->
    <div class="rounded-lg border bg-white p-6 shadow-sm">
      <span
        class="inline-block rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-semibold text-emerald-800"
      >
        Vue 3 + Rolldown-Vite + @originjs/vite-plugin-federation
      </span>
      <h2 class="mt-2 text-2xl font-bold text-slate-900">
        Dokumentasi Teknis Module Federation (Host Vue 3)
      </h2>
      <p class="mt-2 text-sm text-slate-600">
        Panduan teknis konsumsi komponen remote React dari host
        <code>Vue 3</code> menggunakan <code>&lt;ReactRemoteWrapper /&gt;</code>
        dan <code>mountAdapter</code>.
      </p>

      <div class="mt-4 flex flex-wrap gap-2 border-t pt-4">
        <a
          v-for="s in sections"
          :key="s.id"
          :href="`#${s.id}`"
          class="rounded-md border bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
        >
          {{ s.label }}
        </a>
      </div>
    </div>

    <!-- Section 1 -->
    <section
      id="arsitektur"
      class="rounded-lg border bg-white p-6 shadow-sm"
    >
      <h3 class="text-lg font-bold text-slate-900">
        1. Arsitektur &amp; Flow Eksekusi
      </h3>
      <p class="mt-1 text-sm text-slate-600">
        <code>host-vue</code> menggunakan
        <code>@originjs/vite-plugin-federation</code> (dengan
        <code>shared: {}</code>) untuk memuat <code>remoteReact/mountAdapter</code>
        secara dinamis, lalu menjembatani lifecycle Vue ke React 19
        <code>createRoot</code>.
      </p>

      <div class="mt-4 grid gap-3 sm:grid-cols-5">
        <div
          v-for="item in flowSteps"
          :key="item.step"
          class="rounded-md border bg-slate-50 p-3 text-xs"
        >
          <div class="font-bold text-slate-900">{{ item.step }}</div>
          <div class="mt-0.5 font-semibold text-emerald-700">
            {{ item.title }}
          </div>
          <p class="mt-1 text-slate-600">{{ item.desc }}</p>
        </div>
      </div>
    </section>

    <!-- Section 2 -->
    <section id="konsep" class="rounded-lg border bg-white p-6 shadow-sm">
      <h3 class="text-lg font-bold text-slate-900">
        2. Kenapa Ada Ini &amp; Itu? (Bedah Konsep)
      </h3>
      <ul class="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-700">
        <li>
          <strong><code>mountAdapter</code> + <code>{ update, unmount }</code>:</strong>
          Template Vue tidak dapat me-render JSX React. Adapter imperatif
          membuat 1 React root per wrapper dan memungkinkan update props (seperti
          <code>open: true/false</code>) tanpa menghancurkan state internal modal.
        </li>
        <li>
          <strong><code>shared: {}</code> di Vue vs <code>eager: true</code> di Remote:</strong>
          Karena Vue tidak memiliki <code>react</code> di <code>node_modules</code>,
          <code>shared</code> di Vue dibiarkan kosong. Pengaturan
          <code>eager: true</code> di <code>remote-react</code> memastikan remote
          memakai salinan React miliknya sendiri tanpa error missing shared scope.
        </li>
        <li>
          <strong>Pin <code>rolldown-vite@7.1.14</code> di <code>host-vue</code>:</strong>
          Menyamakan versi bundler dengan <code>remote-react</code> agar perilaku
          ESM chunk &amp; <code>@originjs/vite-plugin-federation@^1.4.1</code>
          identik.
        </li>
        <li>
          <strong>Anti Double-Wrapping (<code>RemoteProviderContext</code>):</strong>
          Mencegah <code>&lt;div id="remote-react-root"&gt;</code> ter-render
          bersarang ganda saat komponen di-mount lewat <code>mountAdapter</code>.
        </li>
        <li>
          <strong>Isolasi Folder &amp; Node 16:</strong> Tanpa hoisting di root,
          <code>host-vue</code> bebas memakai Bun + Node 22 sementara
          <code>host-angular-12</code> tetap aman di Node 16.
        </li>
      </ul>

      <div
        class="mt-5 rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950"
      >
        <div class="font-bold text-emerald-900">
          Kenapa di Lab Ini Terasa Mulus? (5 Jebakan yang Sudah Dihindari Sejak
          Awal)
        </div>
        <ol class="mt-2 list-decimal space-y-1 pl-5 text-xs text-emerald-900">
          <li>
            <strong>Adapter imperatif tersedia:</strong> <code>remote-react</code>
            sudah mengekspos <code>./mountAdapter</code> dengan
            <code>TooltipProvider</code> &amp; <code>RemoteProvider</code>.
          </li>
          <li>
            <strong>CORS preview aktif:</strong> <code>remote-react</code>
            menyajikan <code>remoteEntry.js</code> via <code>vite preview</code>
            dengan <code>cors: true</code>.
          </li>
          <li>
            <strong>Reactivity Vue Proxy bekerja native:</strong> Callback React
            yang mengubah <code>ref</code> Vue langsung memicu re-render template
            Vue tanpa wrapper zona tambahan.
          </li>
          <li>
            <strong>Deep watch &amp; cleanup sudah terpasang:</strong>
            <code>watch(..., { deep: true })</code> dan guard
            <code>isDestroyed</code> mencegah stale props &amp; memory leak.
          </li>
          <li>
            <strong>Sama-sama memakai Tailwind v4:</strong> Benturan preflight di
            <code>host-vue</code> tidak separah host Vanilla CSS / Angular Material.
          </li>
        </ol>
      </div>
    </section>

    <!-- Section 3 -->
    <section id="kode" class="rounded-lg border bg-white p-6 shadow-sm">
      <h3 class="text-lg font-bold text-slate-900">
        3. Bedah Kode Kunci (<code>host-vue</code>)
      </h3>
      <p class="mt-1 text-sm text-slate-600">
        Konfigurasi federasi dan wrapper reusable
        <code>ReactRemoteWrapper.vue</code>:
      </p>
      <pre
        class="mt-3 overflow-x-auto rounded-lg bg-slate-900 p-4 text-xs leading-relaxed text-slate-100"
      ><code>{{ vueWrapperCode }}</code></pre>
    </section>

    <!-- Section 4 -->
    <section id="error" class="rounded-lg border bg-white p-6 shadow-sm">
      <h3 class="text-lg font-bold text-slate-900">
        4. Katalog Kemungkinan Error &amp; Troubleshooting
      </h3>
      <div class="mt-4 space-y-3">
        <div
          v-for="err in errors"
          :key="err.title"
          class="rounded-lg border border-red-200 bg-red-50/60 p-4 text-sm"
        >
          <div class="font-semibold text-red-900">{{ err.title }}</div>
          <pre
            class="mt-1.5 overflow-x-auto rounded bg-white p-2 text-xs text-red-700"
          >{{ err.message }}</pre>
          <p class="mt-2 text-xs text-slate-700">
            <strong>Penyebab:</strong> {{ err.cause }}
          </p>
          <p class="mt-1 text-xs text-emerald-900">
            <strong>Solusi:</strong> {{ err.fix }}
          </p>
        </div>
      </div>
    </section>

    <!-- Section 5 -->
    <section
      id="production"
      class="rounded-lg border bg-white p-6 shadow-sm"
    >
      <h3 class="text-lg font-bold text-slate-900">
        5. Real Project &amp; Production Reality Check (Gap Lab vs Kantor)
      </h3>
      <div class="mt-4 space-y-4 text-sm text-slate-700">
        <div class="rounded-lg border border-amber-300 bg-amber-50 p-4">
          <div class="font-semibold text-amber-950">
            1. CORS Production (Nginx/CDN) &amp; 3. Cache Busting
            <code>remoteEntry.js</code>
          </div>
          <p class="mt-1 text-xs text-amber-900">
            Server remote wajib mengirim <code>Access-Control-Allow-Origin</code>
            eksplisit (bukan <code>*</code> jika pakai credentials), menangani
            preflight <code>OPTIONS</code>, dan mematikan cache khusus
            <code>remoteEntry.js</code> agar deploy baru tidak menyebabkan 404
            chunk lama.
          </p>
          <pre
            class="mt-2 overflow-x-auto rounded bg-slate-900 p-3 text-xs text-slate-100"
          ><code>{{ nginxSnippet }}</code></pre>
        </div>

        <div class="grid gap-3 md:grid-cols-2">
          <div class="rounded-md border p-4">
            <div class="font-semibold text-slate-900">
              2. CSP &amp; HTTPS Mixed Content
            </div>
            <p class="mt-1 text-xs text-slate-600">
              Masukkan domain remote ke whitelist <code>script-src</code>,
              <code>connect-src</code>, dan <code>style-src</code>. Host HTTPS
              tidak boleh memuat remote HTTP.
            </p>
          </div>
          <div class="rounded-md border p-4">
            <div class="font-semibold text-slate-900">
              4. Bentrok Auth, <code>sessionStorage</code>, &amp; Axios
              Interceptor
            </div>
            <p class="mt-1 text-xs text-slate-600">
              Interceptor Axios di remote kantor memanggil
              <code>window.location.replace()</code> /
              <code>window.location.reload()</code> yang akan me-reload paksa
              seluruh app Vue. Kirim token &amp; callback
              <code>onUnauthorized</code> via props pada mode embedded.
            </p>
          </div>
          <div class="rounded-md border p-4">
            <div class="font-semibold text-slate-900">
              5. Kebocoran Preflight Tailwind v4 &amp; Duplikasi DOM
              <code>id</code>
            </div>
            <p class="mt-1 text-xs text-slate-600">
              Variabel <code>:root</code> dan rule <code>*</code>/<code>body</code>
              dari remote tetap bocor ke dokumen host. Merender banyak
              <code>DirectoryItemRow</code> juga menghasilkan banyak
              <code>id="remote-react-root"</code> sehingga
              <code>getPortalContainer()</code> selalu menargetkan instance
              pertama.
            </p>
          </div>
          <div class="rounded-md border p-4">
            <div class="font-semibold text-slate-900">
              6. Nested Remote &amp; Route-level Remote
              (<code>FeatureRoutes</code>)
            </div>
            <p class="mt-1 text-xs text-slate-600">
              Remote yang memanggil remote lain berisiko menduplikasi instance
              React. <code>FeatureRoutes</code> tidak disarankan di-mount
              langsung di Vue Router tanpa isolasi <code>MemoryRouter</code>.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- Section 6 -->
    <section id="checklist" class="rounded-lg border bg-white p-6 shadow-sm">
      <h3 class="text-lg font-bold text-slate-900">
        6. Checklist Kesiapan Sebelum Implementasi ke Real Project
      </h3>
      <div class="mt-4 grid gap-4 text-xs md:grid-cols-3">
        <div class="rounded-md border p-4">
          <div class="font-bold text-slate-900">Tim Remote React</div>
          <ul class="mt-2 list-disc space-y-1.5 pl-4 text-slate-600">
            <li>
              Ekspos <code>./mountAdapter</code> dengan
              <code>{ update, unmount }</code>.
            </li>
            <li>
              Ubah prefix <code>#id</code> ke <code>.class</code> + portal
              container berbasis <code>ref</code>.
            </li>
            <li>
              Terima <code>token</code> &amp; <code>onUnauthorized</code> via
              props (matikan hard-reload).
            </li>
          </ul>
        </div>
        <div class="rounded-md border p-4">
          <div class="font-bold text-slate-900">Tim Host Vue</div>
          <ul class="mt-2 list-disc space-y-1.5 pl-4 text-slate-600">
            <li>
              Gunakan <code>&lt;ReactRemoteWrapper /&gt;</code> dengan error
              fallback UI.
            </li>
            <li>
              Pastikan <code>unmount()</code> dipanggil di
              <code>onBeforeUnmount</code>.
            </li>
            <li>
              Cek konflik CSS token <code>:root</code> antara tema Vue dan
              remote React.
            </li>
          </ul>
        </div>
        <div class="rounded-md border p-4">
          <div class="font-bold text-slate-900">Tim DevOps / Infra</div>
          <ul class="mt-2 list-disc space-y-1.5 pl-4 text-slate-600">
            <li>
              Atur CORS eksplisit + preflight <code>OPTIONS</code> di Nginx/CDN.
            </li>
            <li>
              Set <code>Cache-Control: no-cache</code> khusus untuk
              <code>remoteEntry.js</code>.
            </li>
            <li>Pastikan HTTPS konsisten &amp; whitelist CSP lengkap.</li>
          </ul>
        </div>
      </div>
    </section>
  </div>
</template>

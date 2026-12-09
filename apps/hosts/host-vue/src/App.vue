<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import RemoteComponent from './components/RemoteComponent.vue'
import DocsPage from './components/DocsPage.vue'

const currentPath = ref(window.location.pathname)

const navigate = (path) => {
  if (currentPath.value === path) return
  window.history.pushState({}, '', path)
  currentPath.value = path
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const onPopState = () => {
  currentPath.value = window.location.pathname
}

onMounted(() => window.addEventListener('popstate', onPopState))
onBeforeUnmount(() => window.removeEventListener('popstate', onPopState))

const isDocsPage = computed(() => currentPath.value.startsWith('/docs'))

const isModalOpen = ref(false)
const selectedItems = ref([
  { id: 'USR-001', name: 'Alya Pratama', title: 'Product Designer' },
])
const eventLog = ref([])

const pushLog = (payload) => {
  eventLog.value = [payload, ...eventLog.value].slice(0, 4)
}

const handleClose = () => {
  isModalOpen.value = false
}

const handleSubmit = (result) => {
  selectedItems.value = Array.isArray(result) ? result : result ? [result] : []
}

const handleDelete = (id) => {
  selectedItems.value = selectedItems.value.filter((item) => item.id !== id)
}

const modalProps = computed(() => ({
  open: isModalOpen.value,
  handleClose,
  config: {
    title: 'Pilih Anggota Tim (dari Vue 3)',
    selectedData: selectedItems.value,
    multiple: true,
  },
  handleSubmit,
}))

const vueRemoteProps = computed(() => ({
  hostName: 'host-vue (:5175)',
  selectedCount: selectedItems.value.length,
  onPing: pushLog,
}))

const angularRemoteProps = computed(() => ({
  hostName: 'host-vue (:5175)',
  selectedCount: selectedItems.value.length,
  onAction: pushLog,
}))
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-900">
    <header class="border-b bg-white">
      <div
        class="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-6 py-4"
      >
        <div>
          <h1 class="text-base font-bold">host-vue (Vue 3 Host)</h1>
          <p class="text-xs text-slate-500">
            Port 5175 → Remotes: React (:5174) · Vue (:5176) · Angular 19 (:4203)
          </p>
        </div>

        <nav class="flex items-center gap-2">
          <a
            href="/"
            class="rounded-md px-3 py-1.5 text-sm font-medium transition"
            :class="
              !isDocsPage
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            "
            @click.prevent="navigate('/')"
          >
            Demo
          </a>
          <a
            href="/docs"
            class="rounded-md px-3 py-1.5 text-sm font-medium transition"
            :class="
              isDocsPage
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            "
            @click.prevent="navigate('/docs')"
          >
            Docs
          </a>
        </nav>
      </div>
    </header>

    <main class="mx-auto max-w-4xl px-6 py-6">
      <DocsPage v-if="isDocsPage" />

      <div v-else class="space-y-6">
        <div class="rounded-lg border bg-white p-6 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span
                class="inline-block rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800"
              >
                React Remote · :5174
              </span>
              <h2 class="mt-1 text-lg font-semibold text-slate-900">
                Component-Level Remote Demo
              </h2>
              <p class="text-sm text-slate-500">
                Mengonsumsi <code>remoteReact/DirectoryPickerModal</code> &amp;
                <code>remoteReact/DirectoryItemRow</code> lewat
                <code>&lt;ReactRemoteWrapper /&gt;</code>.
              </p>
            </div>
            <button
              type="button"
              class="cursor-pointer rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700"
              @click="isModalOpen = true"
            >
              Pilih Anggota (Remote Modal)
            </button>
          </div>

          <div class="mt-5 space-y-2">
            <div
              class="text-xs font-medium uppercase tracking-wide text-slate-500"
            >
              Item Terpilih ({{ selectedItems.length }})
            </div>

            <div
              v-if="selectedItems.length === 0"
              class="rounded border border-dashed p-4 text-center text-sm text-slate-400"
            >
              Belum ada item dipilih.
            </div>

            <div v-else class="space-y-2">
              <RemoteComponent
                v-for="item in selectedItems"
                :key="item.id"
                remote="remoteReact"
                component="DirectoryItemRow"
                :props="{
                  id: item.id,
                  name: item.name,
                  title: item.title,
                  handleDelete,
                }"
              />
            </div>

            <RemoteComponent
              remote="remoteReact"
              component="DirectoryPickerModal"
              :props="modalProps"
            />
          </div>
        </div>

        <!-- Vue 3 Remote + Angular 19 Remote -->
        <div class="space-y-3">
          <div>
            <h2 class="text-base font-bold text-slate-900">
              Multi-Framework Remotes di Host Vue 3 (via Universal
              <code>./mountAdapter</code>)
            </h2>
            <p class="text-xs text-slate-500">
              Menampilkan remote <strong>Vue 3 (:5176)</strong> &amp;
              <strong>Angular 19 Zoneless (:4203)</strong> yang ikut tersinkron
              dengan state pilihan dari modal React.
            </p>
          </div>

          <div class="grid gap-4 md:grid-cols-2">
            <RemoteComponent
              remote="remoteVue"
              component="VueActivityCard"
              :props="vueRemoteProps"
            />
            <RemoteComponent
              remote="remoteAngular"
              component="NgMetricWidget"
              :props="angularRemoteProps"
            />
          </div>

          <div
            v-if="eventLog.length > 0"
            class="rounded-lg border bg-slate-900 p-4 text-xs text-slate-100"
          >
            <div class="font-semibold text-emerald-400">
              Event Diterima oleh Host Vue 3 dari Remote:
            </div>
            <ul class="mt-2 space-y-1 font-mono">
              <li v-for="(ev, idx) in eventLog" :key="idx">
                [{{ ev.timestamp }}] <strong>{{ ev.source }}</strong> →
                {{ JSON.stringify(ev) }}
              </li>
            </ul>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

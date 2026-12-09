<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { REMOTES } from '@/config/remotes'

const adapterCache = new Map()

function loadRemoteAdapter(remoteKey) {
  const entry = REMOTES[remoteKey]
  if (!entry) {
    return Promise.reject(
      new Error(
        `Unknown remote "${remoteKey}". Available: ${Object.keys(REMOTES).join(', ')}`
      )
    )
  }

  if (!adapterCache.has(entry.url)) {
    const p = (async () => {
      const container = await import(/* @vite-ignore */ entry.url)
      if (typeof container.init === 'function') {
        await container.init({})
      }
      const factory = await container.get('./mountAdapter')
      const mod = factory()
      const mountFn = mod.mount || mod.mountReactComponent || mod.default
      if (typeof mountFn !== 'function') {
        throw new Error(`mount() not found in ${remoteKey} ./mountAdapter`)
      }
      return mountFn
    })().catch((err) => {
      adapterCache.delete(entry.url)
      throw err
    })
    adapterCache.set(entry.url, p)
  }

  return adapterCache.get(entry.url)
}

const props = defineProps({
  remote: { type: String, required: true },
  component: { type: String, required: true },
  props: { type: Object, default: () => ({}) },
})

const remoteConfig = computed(() => REMOTES[props.remote])
const containerRef = ref(null)
const errorMessage = ref(null)
const isLoading = ref(true)

let mountedInstance = null
let isDestroyed = false

onMounted(async () => {
  try {
    const mountFn = await loadRemoteAdapter(props.remote)
    if (isDestroyed || !containerRef.value) return
    mountedInstance = mountFn(containerRef.value, props.component, props.props)
    errorMessage.value = null
  } catch (err) {
    errorMessage.value = err?.message || String(err)
  } finally {
    isLoading.value = false
  }
})

watch(
  () => props.props,
  (nextProps) => {
    if (mountedInstance) mountedInstance.update(nextProps)
  },
  { deep: true }
)

onBeforeUnmount(() => {
  isDestroyed = true
  if (mountedInstance) {
    mountedInstance.unmount()
    mountedInstance = null
  }
})
</script>

<template>
  <div class="w-full">
    <div
      v-if="errorMessage"
      class="rounded-lg border border-red-300 bg-red-50 p-4 text-xs text-red-800"
    >
      <div class="font-semibold">
        Gagal memuat {{ remote }}/{{ component }}
      </div>
      <p v-if="remoteConfig?.devCommand" class="mt-1">
        Jalankan <code>{{ remoteConfig.devCommand }}</code> terlebih dahulu.
      </p>
      <pre class="mt-1.5 overflow-auto rounded bg-white/80 p-2">{{
        errorMessage
      }}</pre>
    </div>

    <div v-else-if="isLoading" class="py-2 text-xs text-slate-400">
      Memuat {{ remote }}/{{ component }}...
    </div>

    <div ref="containerRef" class="w-full" />
  </div>
</template>

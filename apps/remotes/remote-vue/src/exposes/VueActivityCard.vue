<script setup>
import { ref } from 'vue'

const props = defineProps({
  hostName: {
    type: String,
    default: 'Unknown Host',
  },
  selectedCount: {
    type: Number,
    default: 0,
  },
  onPing: {
    type: Function,
    default: null,
  },
})

const statuses = ['Online', 'Focus', 'Away']
const currentStatus = ref('Online')
const internalCounter = ref(0)

const sendPing = () => {
  internalCounter.value += 1
  if (typeof props.onPing === 'function') {
    props.onPing({
      source: 'remote-vue',
      status: currentStatus.value,
      counter: internalCounter.value,
      timestamp: new Date().toLocaleTimeString(),
    })
  }
}
</script>

<template>
  <div class="rv-card">
    <div class="rv-header">
      <span class="rv-badge">Vue 3 Remote · :5176</span>
      <span class="rv-host">Host: {{ hostName }}</span>
    </div>

    <h3 class="rv-title">VueActivityCard</h3>
    <p class="rv-desc">
      Komponen Vue 3 murni di-mount via <code>createApp()</code> +
      <code>reactive()</code> di dalam <code>remote-vue/mountAdapter</code>.
    </p>

    <div class="rv-metrics">
      <div class="rv-metric-box">
        <span class="rv-metric-label">Sync dari Host (React Modal)</span>
        <span class="rv-metric-value">{{ selectedCount }} anggota</span>
      </div>
      <div class="rv-metric-box">
        <span class="rv-metric-label">State Internal Vue</span>
        <span class="rv-metric-value">{{ currentStatus }} · #{{ internalCounter }}</span>
      </div>
    </div>

    <div class="rv-actions">
      <div class="rv-pills">
        <button
          v-for="s in statuses"
          :key="s"
          type="button"
          class="rv-pill"
          :class="{ 'rv-pill-active': currentStatus === s }"
          @click="currentStatus = s"
        >
          {{ s }}
        </button>
      </div>

      <button type="button" class="rv-btn" @click="sendPing">
        Kirim Ping ke Host
      </button>
    </div>
  </div>
</template>

<style scoped>
.rv-card {
  box-sizing: border-box;
  border: 1px solid #a7f3d0;
  background: #ffffff;
  border-radius: 10px;
  padding: 16px;
  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  color: #0f172a;
}
.rv-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.rv-badge {
  display: inline-block;
  border-radius: 999px;
  background: #d1fae5;
  color: #065f46;
  padding: 3px 10px;
  font-size: 11px;
  font-weight: 700;
}
.rv-host {
  font-size: 11px;
  color: #64748b;
}
.rv-title {
  margin: 10px 0 4px;
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
}
.rv-desc {
  margin: 0 0 12px;
  font-size: 12px;
  color: #475569;
  line-height: 1.5;
}
.rv-metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-bottom: 12px;
}
.rv-metric-box {
  background: #ecfdf5;
  border: 1px solid #a7f3d0;
  border-radius: 6px;
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.rv-metric-label {
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #047857;
}
.rv-metric-value {
  font-size: 13px;
  font-weight: 700;
  color: #064e3b;
}
.rv-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.rv-pills {
  display: flex;
  gap: 4px;
}
.rv-pill {
  cursor: pointer;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #334155;
  border-radius: 6px;
  padding: 4px 9px;
  font-size: 11px;
  font-weight: 600;
}
.rv-pill-active {
  background: #059669;
  border-color: #059669;
  color: #ffffff;
}
.rv-btn {
  cursor: pointer;
  border: none;
  border-radius: 6px;
  background: #059669;
  color: #ffffff;
  padding: 7px 12px;
  font-size: 12px;
  font-weight: 600;
}
.rv-btn:hover {
  background: #047857;
}
</style>

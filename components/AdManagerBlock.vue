<template>
  <div v-if="enabled && networkCode" class="admanager-block" :class="slotClass">
    <div class="gpt-slot"
         :style="{ display: 'block', minHeight: minHeight }"
         :data-slot-name="slotName || ''"
         :data-ad-format="adFormat"></div>
    <script>
      window.googletag = window.googletag || { cmd: [] };
      googletag.cmd.push(function() {
        googletag.defineSlot('/${networkCode}/${slotName || 'default'}', [[${width}, ${height}]], '${slotDivId}')
          .addService(googletag.pubads());
        googletag.pubads().enableSingleRequest();
        googletag.enableServices();
        googletag.display('${slotDivId}');
      });
    </script>
  </div>
  <div v-if="enabled && !networkCode" class="ad-placeholder">
    <span class="ad-label">Google Ad Manager (networkCode не настроен)</span>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  site: { type: Object, default: null },
  slot: { type: Object, default: () => ({}) },
})

const gpt = computed(() => props.site?.advertising?.googleAdManager || {})
const enabled = computed(() => gpt.value.enabled)
const networkCode = computed(() => gpt.value.networkCode || '')
const slotName = computed(() => props.slot.id || 'default')
const slotDivId = computed(() => `gpt-${slotName.value}-${Math.random().toString(36).slice(2)}`)
const adFormat = computed(() => props.slot.size === 'responsive' ? 'fluid' : 'fixed')
const [width, height] = computed(() => {
  const s = props.slot.size
  if (s === 'responsive') return [0, 0]
  if (s === 'leaderboard') return [728, 90]
  if (s === 'medium-rectangle') return [300, 250]
  if (s === 'skyscraper') return [160, 600]
  return [300, 250]
})
const minHeight = computed(() => width.value === 0 ? '280px' : `${height.value}px`)
const slotClass = computed(() => `ad-slot-${props.slot.label?.toLowerCase().replace(/\s+/g, '-') || 'generic'}`)
</script>

<style scoped>
.admanager-block {
  margin: 24px 0;
  text-align: center;
}
.ad-placeholder {
  margin: 24px 0;
  padding: 20px;
  border: 1px dashed var(--ds-line, #e5e7eb);
  border-radius: 8px;
  background: var(--ds-bg, #f9fafb);
  text-align: center;
  font-size: 12px;
  color: var(--ds-muted, #6b7280);
}
.ad-label {
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
</style>

<template>
  <div v-if="enabled && publisherId" class="adsense-block" :class="slotClass">
    <ins class="adsbygoogle"
         :style="{ display: 'block' }"
         :data-ad-client="`ca-pub-${publisherId}`"
         :data-ad-slot="slotId || ''"
         :data-ad-format="adFormat"
         :data-full-width-responsive="true"></ins>
  </div>
  <div v-if="enabled && !publisherId" class="ad-placeholder">
    <span class="ad-label">AdSense (publisherId не настроен)</span>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  site: { type: Object, default: null },
  slot: { type: Object, default: () => ({}) },
})

const adsense = computed(() => props.site?.advertising?.adsense || {})
const enabled = computed(() => adsense.value.enabled)
const publisherId = computed(() => adsense.value.publisherId || '')
const slotId = computed(() => props.slot.id || '')
const adFormat = computed(() => props.slot.size === 'responsive' ? 'auto' : 'auto')
const slotClass = computed(() => `ad-slot-${props.slot.label?.toLowerCase().replace(/\s+/g, '-') || 'generic'}`)
</script>

<style scoped>
.adsense-block {
  margin: 24px 0;
  text-align: center;
  min-height: 280px;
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

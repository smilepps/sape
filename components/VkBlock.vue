<template>
  <div v-if="enabled && pixelId" class="vk-block" :class="slotClass">
    <div class="vk-ad-block"
         :id="blockId"
         :data-r-id="pixelId"
         :data-r-slot="slotId || ''"></div>
    <script>
      window.vkAd = window.vkAd || [];
      window.vkAd.push(() => {
        VK.AdUnits.insert('${blockId}', '${pixelId}', {
          slot: '${slotId.value || ''}',
          ${widthParam}
          ${heightParam}
        });
      });
    </script>
    <script src="https://vk.com/js/api/openapi.js?169" defer></script>
  </div>
  <div v-if="enabled && !pixelId" class="ad-placeholder">
    <span class="ad-label">VK Реклама (pixelId не настроен)</span>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  site: { type: Object, default: null },
  slot: { type: Object, default: () => ({}) },
})

const vk = computed(() => props.site?.advertising?.vk || {})
const enabled = computed(() => vk.value.enabled)
const pixelId = computed(() => vk.value.pixelId || '')
const slotId = computed(() => props.slot.id || '')
const blockId = computed(() => `vk-ad-${slotId.value || Math.random().toString(36).slice(2)}`)
const widthParam = computed(() => {
  const s = props.slot.size
  if (s === 'responsive') return ''
  if (s === 'leaderboard') return 'width: 728,'
  if (s === 'medium-rectangle') return 'width: 300,'
  if (s === 'skyscraper') return 'width: 160,'
  return ''
})
const heightParam = computed(() => {
  const s = props.slot.size
  if (s === 'responsive') return ''
  if (s === 'leaderboard') return 'height: 90'
  if (s === 'medium-rectangle') return 'height: 250'
  if (s === 'skyscraper') return 'height: 600'
  return ''
})
const slotClass = computed(() => `ad-slot-${props.slot.label?.toLowerCase().replace(/\s+/g, '-') || 'generic'}`)
</script>

<style scoped>
.vk-block {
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

<template>
  <div v-if="enabled && siteId" class="rsya-block" :class="slotClass">
    <div class="ya-ad-block"
         :id="blockId"
         :data-ya-css-id="slotId || ''"></div>
    <script>
      window.yaContextCb = window.yaContextCb || [];
      window.yaContextCb.push(() => {
        Ya.Context.AdManager.render({
          blockId: '${blockId}',
          renderTo: '${blockId}',
          async: true,
          ${widthParam}
          ${heightParam}
        });
      });
    </script>
    <script src="https://yastatic.net/context-content.js" defer></script>
  </div>
  <div v-if="enabled && !siteId" class="ad-placeholder">
    <span class="ad-label">Яндекс РСЯ (siteId не настроен)</span>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  site: { type: Object, default: null },
  slot: { type: Object, default: () => ({}) },
})

const rsya = computed(() => props.site?.advertising?.rsya || {})
const enabled = computed(() => rsya.value.enabled)
const siteId = computed(() => rsya.value.siteId || '')
const slotId = computed(() => props.slot.id || '')
const blockId = computed(() => `ya-rsya-${slotId.value || Math.random().toString(36).slice(2)}`)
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
.rsya-block {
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

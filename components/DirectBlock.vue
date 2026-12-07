<template>
  <div v-if="enabled" class="direct-block" :class="slotClass">
    <div v-if="advertiser && destination" class="direct-ad">
      <a :href="destination" :target="targetBlank ? '_blank' : '_self'" rel="nofollow sponsored noopener" class="direct-link">
        <div class="direct-title">{{ title || 'Реклама' }}</div>
        <div class="direct-description">{{ description }}</div>
      </a>
      <span class="ad-label">Реклама</span>
    </div>
    <div v-else class="ad-placeholder">
      <span class="ad-label">Прямая реклама (не настроена)</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  site: { type: Object, default: null },
  slot: { type: Object, default: () => ({}) },
})

const direct = computed(() => props.site?.advertising?.direct || {})
const enabled = computed(() => direct.value.enabled)
const advertiser = computed(() => direct.value.advertiser || '')
const destination = computed(() => direct.value.destination || '')
const targetBlank = computed(() => direct.value.targetBlank !== false)
const title = computed(() => props.slot.label || 'Рекламное объявление')
const description = computed(() => direct.value.description || 'Перейти на сайт рекламодателя')
const slotClass = computed(() => `ad-slot-${props.slot.label?.toLowerCase().replace(/\s+/g, '-') || 'generic'}`)
</script>

<style scoped>
.direct-block {
  margin: 24px 0;
  text-align: center;
}
.direct-ad {
  display: inline-block;
  max-width: 100%;
}
.direct-link {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  text-decoration: none;
  color: inherit;
  padding: 16px;
  border: 1px solid var(--ds-line, #e5e7eb);
  border-radius: 8px;
  background: var(--ds-bg, #f9fafb);
}
.direct-title {
  font-weight: 600;
  font-size: 16px;
  margin-bottom: 8px;
  color: var(--ds-accent, #2563eb);
}
.direct-description {
  font-size: 14px;
  color: var(--ds-ink, #111827);
  line-height: 1.5;
}
.ad-label {
  display: block;
  margin-top: 8px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--ds-muted, #6b7280);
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
</style>

<template>
  <div v-if="enabled" class="native-block" :class="slotClass">
    <div v-if="advertiser && destination" class="native-ad">
      <div class="native-image" v-if="imageUrl">
        <img :src="imageUrl" :alt="title" class="native-img" />
      </div>
      <div class="native-content">
        <div class="native-title">{{ title || 'Спонсорский контент' }}</div>
        <div class="native-description">{{ description }}</div>
      </div>
      <a :href="destination" :target="targetBlank ? '_blank' : '_self'" rel="nofollow sponsored noopener" class="native-cta">
        {{ ctaText || 'Перейти' }}
      </a>
      <span class="ad-label">Реклама</span>
    </div>
    <div v-else class="ad-placeholder">
      <span class="ad-label">Нативная реклама (не настроена)</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  site: { type: Object, default: null },
  slot: { type: Object, default: () => ({}) },
})

const native = computed(() => props.site?.advertising?.native || {})
const enabled = computed(() => native.value.enabled)
const advertiser = computed(() => native.value.advertiser || '')
const destination = computed(() => native.value.destination || '')
const targetBlank = computed(() => native.value.targetBlank !== false)
const imageUrl = computed(() => native.value.imageUrl || '')
const title = computed(() => native.value.title || props.slot.label || 'Спонсорский контент')
const description = computed(() => native.value.description || 'Рекомендуем ознакомиться с предложением партнёра')
const ctaText = computed(() => native.value.ctaText || 'Подробнее')
const slotClass = computed(() => `ad-slot-${props.slot.label?.toLowerCase().replace(/\s+/g, '-') || 'generic'}`)
</script>

<style scoped>
.native-block {
  margin: 24px 0;
}
.native-ad {
  display: flex;
  gap: 16px;
  align-items: flex-start;
  padding: 20px;
  border: 1px solid var(--ds-line, #e5e7eb);
  border-radius: 8px;
  background: var(--ds-bg, #f9fafb);
  max-width: 100%;
}
.native-image {
  flex: 0 0 auto;
}
.native-img {
  width: 120px;
  height: 80px;
  object-fit: cover;
  border-radius: 6px;
}
.native-content {
  flex: 1;
  min-width: 0;
}
.native-title {
  font-weight: 600;
  font-size: 15px;
  margin-bottom: 6px;
  color: var(--ds-ink, #111827);
}
.native-description {
  font-size: 13px;
  color: var(--ds-muted, #6b7280);
  line-height: 1.5;
  margin-bottom: 12px;
}
.native-cta {
  display: inline-block;
  padding: 8px 16px;
  background: var(--ds-accent, #2563eb);
  color: #fff;
  text-decoration: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
}
.native-cta:hover {
  opacity: 0.9;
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

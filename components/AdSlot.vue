<template>
  <div class="ad-slot-wrapper" :class="slotClass" v-if="slot.enabled">
    <!-- Sape (через API /api/ads) -->
    <SapeBlock v-if="slot.provider === 'sape'" :site="site" :slot="slot" />

    <!-- Google AdSense -->
    <AdSenseBlock v-else-if="slot.provider === 'adsense'" :site="site" :slot="slot" />

    <!-- Google Ad Manager (GPT) -->
    <AdManagerBlock v-else-if="slot.provider === 'admanager'" :site="site" :slot="slot" />

    <!-- Яндекс РСЯ -->
    <RsyaBlock v-else-if="slot.provider === 'rsya'" :site="site" :slot="slot" />

    <!-- VK Реклама -->
    <VkBlock v-else-if="slot.provider === 'vk'" :site="site" :slot="slot" />

    <!-- Прямые рекламодатели -->
    <DirectBlock v-else-if="slot.provider === 'direct'" :site="site" :slot="slot" />

    <!-- Нативные площадки -->
    <NativeBlock v-else-if="slot.provider === 'native'" :site="site" :slot="slot" />

    <!-- Placeholder если провайдер не выбран -->
    <div v-else class="ad-placeholder">
      <span class="ad-label">Рекламный слот "{{ slot.label }}" (провайдер не выбран)</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import SapeBlock from '@/components/SapeBlock.vue'
import AdSenseBlock from '@/components/AdSenseBlock.vue'
import AdManagerBlock from '@/components/AdManagerBlock.vue'
import RsyaBlock from '@/components/RsyaBlock.vue'
import VkBlock from '@/components/VkBlock.vue'
import DirectBlock from '@/components/DirectBlock.vue'
import NativeBlock from '@/components/NativeBlock.vue'

const props = defineProps({
  name: { type: String, required: true },
  site: { type: Object, default: null },
})

const slot = computed(() => {
  const slots = props.site?.advertising?.slots || {}
  return slots[props.name] || { enabled: false, label: props.name, provider: '' }
})

const slotClass = computed(() => `ad-slot-${props.name.toLowerCase()}`)
</script>

<style scoped>
.ad-slot-wrapper {
  margin: 24px 0;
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
  display: block;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
</style>

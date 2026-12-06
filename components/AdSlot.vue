<template>
  <div class="ad-slot" :name="name" v-if="slot.enabled">
    <div class="ad-slot-label">{{ slot.label }}</div>
    <!-- Ad code injected here -->
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  name: { type: String, required: true },
  site: { type: Object, default: null },
})

const slot = computed(() => {
  const slots = props.site?.advertising?.slots || {}
  return slots[props.name] || { enabled: false, label: props.name }
})
</script>

<style scoped>
.ad-slot {
  margin: 24px 0;
  padding: 20px;
  border: 1px dashed var(--ds-line, #e5e7eb);
  border-radius: 8px;
  background: var(--ds-bg, #f9fafb);
  text-align: center;
  font-size: 12px;
  color: var(--ds-muted, #6b7280);
}
.ad-slot-label {
  margin-bottom: 8px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
</style>

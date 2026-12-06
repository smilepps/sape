<template>
  <nav class="breadcrumbs" aria-label="Breadcrumb">
    <ol class="breadcrumb-list">
      <li class="breadcrumb-item">
        <a :href="homeUrl" class="breadcrumb-link">{{ homeLabel }}</a>
      </li>
      <li v-if="categoryLabel" class="breadcrumb-item">
        <span class="breadcrumb-separator">›</span>
        <a :href="categoryUrl" class="breadcrumb-link">{{ categoryLabel }}</a>
      </li>
      <li v-if="currentLabel" class="breadcrumb-item breadcrumb-current">
        <span class="breadcrumb-separator">›</span>
        <span class="breadcrumb-text">{{ currentLabel }}</span>
      </li>
    </ol>
  </nav>
</template>

<script setup>
import { computed } from 'vue'
import { useNuxtApp } from '#app'
import { useUi } from '@/composables/useUi'

const props = defineProps({
  categoryLabel: { type: String, default: '' },
  categoryId: { type: String, default: '' },
  currentLabel: { type: String, default: '' },
})

const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)
const { ui } = useUi()

const homeUrl = computed(() => '/')
const homeLabel = computed(() => ui.value?.home || 'Главная')
const categoryUrl = computed(() => {
  const id = props.categoryId || props.categoryLabel
  return '/category/' + encodeURIComponent(id)
})
</script>

<style scoped>
.breadcrumbs {
  max-width: 760px;
  margin: 0 auto;
  padding: 16px 28px 0;
}
.breadcrumb-list {
  list-style: none;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0;
  margin: 0;
  flex-wrap: wrap;
  font-size: 13px;
}
.breadcrumb-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.breadcrumb-link {
  color: var(--ds-muted, #6b7280);
  text-decoration: none;
  transition: color 0.2s;
}
.breadcrumb-link:hover {
  color: var(--ds-accent, #42b883);
}
.breadcrumb-separator {
  color: var(--ds-line, #d1d5db);
  font-size: 14px;
}
.breadcrumb-current .breadcrumb-text {
  color: var(--ds-ink, #111827);
  font-weight: 500;
}
@media (max-width: 640px) {
  .breadcrumbs {
    padding: 12px 18px 0;
  }
  .breadcrumb-list {
    font-size: 12px;
    gap: 6px;
  }
}
</style>
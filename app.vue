<script setup>
import { computed, defineAsyncComponent } from 'vue'

const nuxtApp = useNuxtApp()

// Домен/локальный host -> topic читается из PostgreSQL `site_registry`.
// Каждый topic получает независимые components/topic/<topic>/{Layout.vue,styles.css,site.json}.
const topicLayouts = import.meta.glob('./components/topic/*/Layout.vue')
const topic = computed(() => String(nuxtApp.$siteTopic || nuxtApp.$site?.topic || '').toLowerCase())
const layoutComponent = computed(() => {
  const perTopic = topicLayouts[`./components/topic/${topic.value}/Layout.vue`]
  const fallback = topicLayouts['./components/topic/default/Layout.vue']
  const loader = perTopic || fallback
  return loader ? defineAsyncComponent(loader) : null
})
</script>

<template>
  <Suspense>
    <template #default>
      <component :is="layoutComponent" v-if="layoutComponent">
        <NuxtPage />
      </component>
      <NuxtPage v-else />
    </template>
  </Suspense>
</template>

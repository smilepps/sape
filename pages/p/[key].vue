<template>
  <SitePage :page="page" />
</template>

<script setup>
import { computed } from 'vue'
import { createError, useRoute } from '#app'
import SitePage from '@/components/SitePage.vue'

const nuxtApp = useNuxtApp()
const route = useRoute()
const site = computed(() => nuxtApp.$site || null)

const key = computed(() => String(route.params.key || ''))

const page = computed(() => {
  const pages = site.value?.pages || {}
  const data = pages[key.value]
  if (!data || typeof data !== 'object') {
    throw createError({ statusCode: 404, statusMessage: 'Страница не найдена' })
  }
  return data
})
</script>
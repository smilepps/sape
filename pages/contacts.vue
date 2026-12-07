<template>
  <SitePage :page="page" />
</template>

<script setup>
import { createError, computed } from '#imports'
import SitePage from '@/components/SitePage.vue'

const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)

const page = computed(() => {
  const data = site.value?.pages?.contacts
  if (!data || typeof data !== 'object') {
    throw createError({ statusCode: 404, statusMessage: 'Страница не найдена' })
  }
  return data
})
</script>
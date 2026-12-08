<template>
  <div class="sape-block" v-if="html">
    <div v-html="html" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useAsyncData } from '#app'

const props = defineProps({
  site: { type: Object, default: null },
  position: { type: String, default: 'article-bottom' },
})

// Хосты сайтов, добавленных в SAPE (бэклинки): host -> папка сайта в sites/.
// Блок выводится только на них, остальные сайты не затронуты.
const SAPE_SITES = {
  'xn---24-5cdkt0dfvpe9b.xn--p1ai': 'avto', // авто-центр24.рф
  'stroyio.ru': 'stroy', // СтройБаза
}
const SAPE_HOSTS = new Set(Object.keys(SAPE_SITES))

const requestUrl = useRequestURL()
const host = String(requestUrl.host || '').toLowerCase()

// Блок нужен только в SSR-HTML страницы (его видит робот SAPE),
// данные берутся серверным путём: Nuxt -> Caddy(:8090) -> php-fpm -> backlinks.php
const { data } = useAsyncData(
  `sape-${props.position}-${host}${requestUrl.pathname}`,
  async () => {
    if (!import.meta.server) return { html: '' }
    if (!SAPE_HOSTS.has(host)) return { html: '' }
    try {
      const html = await $fetch('http://caddy:8090/sape-page.php', {
        query: { site: SAPE_SITES[host], host, uri: requestUrl.pathname + requestUrl.search },
        responseType: 'text',
        timeout: 10_000,
      })
      return { html: String(html || '') }
    } catch {
      return { html: '' }
    }
  },
  { default: () => ({ html: '' }) },
)

const html = computed(() => data.value?.html || '')
</script>

<style scoped>
.sape-block {
  margin: 24px 0;
  text-align: center;
}
</style>
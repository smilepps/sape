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

const sapeConfig = props.site?.sape || {}
const userCode = sapeConfig.user_code || ''
const siteId = sapeConfig.site_id || ''
const maxLinks = sapeConfig.max_links_per_block || 2

const { data, pending, error } = useAsyncData(
  `sape-${props.position}-${userCode}`,
  () => {
    if (!userCode) return { html: '' }
    return fetch(`/api/ads?user_code=${encodeURIComponent(userCode)}&site_id=${encodeURIComponent(siteId)}&max_links=${encodeURIComponent(maxLinks)}`)
      .then((r) => r.json())
  },
  { server: true, immediate: !!userCode }
)

const html = computed(() => data.value?.html || '')
</script>

<style scoped>
.sape-block {
  margin: 24px 0;
  text-align: center;
}
</style>

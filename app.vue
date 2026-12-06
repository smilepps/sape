<script setup>
const nuxtApp = useNuxtApp()

// Домен → тематический макет (layouts/topic-<тематика>.vue).
// Карта тематик дублируется в config.json (topics).
const LAYOUT_BY_HOST = {
  'avto-blog.ru': 'topic-avto',
  'bio.com': 'topic-bio',
  'bio.localhost': 'site-bio-localhost',
  'building-supplies.com': 'topic-stroy',
  'cloud-hosting.com': 'topic-hosting',
  'dwsads': 'topic-diy',
  'dwsads.localhost': 'topic-diy',
  'home-repair.com': 'topic-remont',
  'nedvizhimost-gid.ru': 'topic-real-estate',
  'travel-guide.com': 'topic-travel',
  'web-smile.ru': 'topic-tech',
  'xn----htbkafun0adjt5i.xn--p1ai': 'topic-interior',
}

const host = computed(() => String(nuxtApp.$siteHost || nuxtApp.$site?.domain || 'localhost').toLowerCase())
const layoutName = computed(() => LAYOUT_BY_HOST[host.value] || 'default')
</script>

<template>
  <NuxtLayout :name="layoutName">
    <NuxtPage />
  </NuxtLayout>
</template>

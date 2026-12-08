<template>
  <div class="real-estate-layout site-wrapper site-nedvizhimost-gid-ru">
    <RealEstateHeader :site="site" />
    <main id="main" class="real-estate-main">
      <slot />
    <PopularTags class="topic-popular-tags" />
    </main>
    <RealEstateFooter :site="site" />
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useHead, useNuxtApp, useRoute } from '#app'
import { useTheme } from '@/composables/useTheme'
import RealEstateHeader from '@/components/topic/real-estate/RealEstateHeader.vue'
import RealEstateFooter from '@/components/topic/real-estate/RealEstateFooter.vue'
import './styles.css'

const nuxtApp = useNuxtApp()
const route = useRoute()
const site = computed(() => nuxtApp.$site || null)

const { isDark, init: initTheme } = useTheme()

onMounted(() => {
  initTheme()
})

const siteUrl = computed(() => {
  if (site.value?.canonicalUrl) return String(site.value.canonicalUrl).replace(/\/$/, '')
  if (typeof window !== 'undefined') return window.location.origin
  return ''
})

const pageUrl = computed(() => {
  const path = route.path === '/' ? '/' : route.path
  return `${siteUrl.value}${path}`
})

const pageTitle = computed(() => site.value?.seoTitle || site.value?.title || 'НЕДВИЖИМОСТЬ ГИД')
const pageDescription = computed(() => site.value?.seoDescription || site.value?.description || '')
const pageImage = computed(() => {
  const image = site.value?.heroImage || '/assets/hero.svg'
  if (String(image).startsWith('http')) return image
  return `${siteUrl.value}${image}`
})

const organizationSchema = computed(() => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'НЕДВИЖИМОСТЬ ГИД',
  url: siteUrl.value,
  logo: pageImage.value,
}))

useHead(() => ({
  title: pageTitle.value,
  htmlAttrs: { lang: 'ru' },
  bodyAttrs: { class: isDark.value ? 'real-estate-site dark' : 'real-estate-site' },
  link: [
    { rel: 'canonical', href: pageUrl.value },
    { rel: 'icon', type: 'image/svg+xml', href: `/favicons/${site.value?.domain || 'real-estate.localhost'}.svg` }
  ],
  meta: [
    { name: 'description', content: pageDescription.value },
    { property: 'og:type', content: 'website' },
    { property: 'og:title', content: pageTitle.value },
    { property: 'og:description', content: pageDescription.value },
    { property: 'og:url', content: pageUrl.value },
    { property: 'og:image', content: pageImage.value },
    { property: 'og:site_name', content: 'НЕДВИЖИМОСТЬ ГИД' },
    { property: 'og:locale', content: 'ru_RU' },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: pageTitle.value },
    { name: 'twitter:description', content: pageDescription.value },
    { name: 'twitter:image', content: pageImage.value },
  ],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify(organizationSchema.value),
    },
  ],
}))
</script>

<style scoped>
.real-estate-layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: var(--ds-bg);
  color: var(--ds-ink);
}

.real-estate-main {
  flex: 1;
}
</style>
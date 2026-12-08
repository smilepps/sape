<template>
  <div class="bio-layout">
    <BioHeader :site="site" />
    <main id="main" class="bio-main">
      <slot />
    <PopularTags class="topic-popular-tags" />
    </main>
    <BioFooter :site="site" />
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useHead, useNuxtApp, useRoute } from '#app'
import { useTheme } from '@/composables/useTheme'
import BioHeader from '@/components/topic/bio-localhost/BioHeader.vue'
import BioFooter from '@/components/topic/bio-localhost/BioFooter.vue'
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

const pageTitle = computed(() => site.value?.seoTitle || site.value?.title || 'BIO')
const pageDescription = computed(() => site.value?.seoDescription || site.value?.description || '')
const pageImage = computed(() => {
  const image = site.value?.heroImage || '/assets/hero.svg'
  if (String(image).startsWith('http')) return image
  return `${siteUrl.value}${image}`
})

const organizationSchema = computed(() => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'BIO',
  url: siteUrl.value,
  logo: pageImage.value,
}))

useHead(() => ({
  title: pageTitle.value,
  htmlAttrs: { lang: 'ru' },
  bodyAttrs: { class: isDark.value ? 'bio-site dark' : 'bio-site' },
  link: [
    { rel: 'canonical', href: pageUrl.value },
    { rel: 'icon', type: 'image/svg+xml', href: `/favicons/${site.value?.domain || 'bio.localhost'}.svg` }
  ],
  meta: [
    { name: 'description', content: pageDescription.value },
    { property: 'og:type', content: 'website' },
    { property: 'og:title', content: pageTitle.value },
    { property: 'og:description', content: pageDescription.value },
    { property: 'og:url', content: pageUrl.value },
    { property: 'og:image', content: pageImage.value },
    { property: 'og:site_name', content: 'BIO' },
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
.bio-layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: var(--ds-bg);
  color: var(--ds-ink);
}

.bio-main {
  flex: 1;
}
</style>

<!-- one file one site: bio.localhost -->
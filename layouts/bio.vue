<template>
  <div class="bio-layout">
    <BioHeader :site="site" />
    <main id="main" class="bio-main">
      <slot />
    </main>
    <BioFooter :site="site" />
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useHead, useNuxtApp, useRoute } from '#app'
import { useLang } from '@/composables/useLang'
import { useTheme } from '@/composables/useTheme'
import BioHeader from '@/components/bio/BioHeader.vue'
import BioFooter from '@/components/bio/BioFooter.vue'
import '@/assets/css/bio-fonts.css'
import '@/assets/css/bio.css'

const nuxtApp = useNuxtApp()
const route = useRoute()
const site = computed(() => nuxtApp.$site || null)

const { currentLang } = useLang()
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

const SUPPORTED_LANGS = ['en', 'ru', 'es', 'de', 'fr', 'zh', 'ja', 'uk', 'ko', 'pt', 'bn', 'it', 'fa', 'cs', 'zh-hk', 'pl']

const hreflangLinks = computed(() => {
  const links = SUPPORTED_LANGS.map((language) => ({
    rel: 'alternate',
    hreflang: language,
    href: pageUrl.value,
  }))
  links.push({ rel: 'alternate', hreflang: 'x-default', href: pageUrl.value })
  return links
})

useHead(() => ({
  title: pageTitle.value,
  htmlAttrs: { lang: currentLang.value },
  bodyAttrs: { class: isDark.value ? 'bio-site dark' : 'bio-site' },
  link: [
    { rel: 'canonical', href: pageUrl.value },
    { rel: 'icon', type: 'image/svg+xml', href: `/favicons/${site.value?.domain || 'bio.com'}.svg` },
    ...hreflangLinks.value,
  ],
  meta: [
    { name: 'description', content: pageDescription.value },
    { property: 'og:type', content: 'website' },
    { property: 'og:title', content: pageTitle.value },
    { property: 'og:description', content: pageDescription.value },
    { property: 'og:url', content: pageUrl.value },
    { property: 'og:image', content: pageImage.value },
    { property: 'og:site_name', content: 'BIO' },
    { property: 'og:locale', content: currentLang.value === 'ru' ? 'ru_RU' : 'en_US' },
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

<template>
  <div class="site-wrapper" :style="designVars">
    <Head />
    <Header :site="site" :dark="isDark" :current-lang="currentLang" />
    <main id="main" class="site-main">
      <slot />
    </main>
    <PopularArticles v-if="showPopular" />
    <PopularTags v-if="showPopular" />
    <Footer :site="site" />
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useHead, useNuxtApp, useCookie } from '#app'
import { useLang } from '@/composables/useLang'
import { useTheme } from '@/composables/useTheme'
import Header from '@/components/Header.vue'
import Footer from '@/components/Footer.vue'
import PopularArticles from '@/components/PopularArticles.vue'
import PopularTags from '@/components/PopularTags.vue'

const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)

const { currentLang } = useLang()
const { isDark, init: initTheme } = useTheme()
const langCookie = useCookie('lang', { default: () => null })

const showPopular = computed(() => {
  if (typeof window !== 'undefined') {
    return window.location.pathname === '/'
  }
  return true
})

onMounted(() => {
  initTheme()
})

const siteUrl = computed(() => {
  const canonical = site.value?.canonicalUrl
  if (canonical) return canonical
  if (typeof window !== 'undefined') return window.location.origin
  return ''
})

const currentPath = computed(() => {
  if (typeof window !== 'undefined') return window.location.pathname
  return '/'
})

const designVars = computed(() => {
  const tokens = site.value?.designTokens
  if (!tokens || typeof tokens !== 'object') return {}

  const vars = {}
  for (const [key, value] of Object.entries(tokens)) {
    if (typeof value !== 'string' || !value.trim()) continue
    const cssName = '--ds-' + key.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())
    vars[cssName] = value
  }

  // Override with dark tokens when dark mode is active
  if (isDark.value) {
    vars['--ds-bg'] = '#0f0f13'
    vars['--ds-paper'] = '#17171d'
    vars['--ds-ink'] = '#f3f4f6'
    vars['--ds-muted'] = '#9ca3af'
    vars['--ds-line'] = '#27272a'
    vars['--ds-accent'] = '#a78bfa'
    vars['--ds-accent-soft'] = '#1e1b4b'
  }

  return vars
})

const pageTitle = computed(() => site.value?.seoTitle || site.value?.title || 'WebSmile')
const pageDescription = computed(() => site.value?.seoDescription || site.value?.description || '')
const pageImage = computed(() => {
  const img = site.value?.heroImage || '/assets/hero.svg'
  if (img.startsWith('http')) return img
  return siteUrl.value + img
})
const pageUrl = computed(() => siteUrl.value + currentPath.value)
const langCode = computed(() => currentLang.value)

const organizationSchema = computed(() => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: site.value?.brand || site.value?.title || 'WebSmile',
  url: siteUrl.value,
  logo: pageImage.value,
}))

const SUPPORTED_LANGS = ['en', 'ru', 'es', 'de', 'fr', 'zh', 'ja', 'uk', 'ko', 'pt', 'bn', 'it', 'fa', 'cs', 'zh-hk', 'pl']

const hreflangLinks = computed(() => {
  const base = pageUrl.value
  const links = SUPPORTED_LANGS.map(l => ({
    rel: 'alternate',
    hreflang: l,
    href: base,
  }))
  links.push({ rel: 'alternate', hreflang: 'x-default', href: base })
  return links
})

useHead(() => ({
  title: pageTitle.value,
  htmlAttrs: { lang: langCode.value },
  bodyAttrs: { class: isDark.value ? 'dark' : '' },
  link: [
    { rel: 'canonical', href: pageUrl.value },
    { rel: 'icon', type: 'image/svg+xml', href: `/favicons/${site.value?.domain || 'localhost'}.svg` },
    { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
    { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
    {
      rel: 'stylesheet',
      href: 'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=DM+Sans:wght@400;500;700&family=DM+Mono&family=DM+Serif+Display&family=Fraunces:opsz,wght@9..144,400;9..144,600&family=Inter:wght@400;500;600&family=Space+Grotesk:wght@500;600;700&family=Sora:wght@500;600;700&family=JetBrains+Mono:wght@400;500&display=swap',
    },
    ...hreflangLinks.value,
  ],
  meta: [
    { name: 'description', content: pageDescription.value },
    // Open Graph
    { property: 'og:type', content: 'website' },
    { property: 'og:title', content: pageTitle.value },
    { property: 'og:description', content: pageDescription.value },
    { property: 'og:url', content: pageUrl.value },
    { property: 'og:image', content: pageImage.value },
    { property: 'og:site_name', content: site.value?.brand || site.value?.title || 'WebSmile' },
    { property: 'og:locale', content: langCode.value === 'ru' ? 'ru_RU' : 'en_US' },
    // Twitter Cards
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
.site-wrapper {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
.site-main {
  flex: 1;
}
</style>

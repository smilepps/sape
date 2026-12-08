<template>
  <div class="article-page">
    <Breadcrumbs
      :category-label="article?.categoryLabel"
      :category-id="article?.category"
      :current-label="article?.title"
    />
    <article class="article-shell" v-if="article">
      <header class="article-header">
        <div class="article-kicker">{{ article.categoryLabel }}</div>
        <h1 class="article-title">{{ article.title }}</h1>
        <p class="article-excerpt">{{ article.excerpt }}</p>
        <div class="article-meta">
          <span v-if="article.datePublished">Опубликовано: {{ formatArticleDate(article.datePublished) }}</span>
          <span v-if="article.dateModified && article.dateModified !== article.datePublished">Обновлено: {{ formatArticleDate(article.dateModified) }}</span>
        </div>
        <img
          class="article-image"
          :src="article.image || '/assets/hero.svg'"
          :alt="article.imageAlt || article.title"
        />
      </header>

      <div class="article-content" v-html="renderedBody"></div>

      <TableOfContents :sections="article?.sections || []" />

      <component :is="topicArticleLinks" v-if="topicArticleLinks" :article="article" :slug="slug" />

      <LikeButton v-if="showLikes" :slug="slug" :tags="article?.tags || []" @tag-click="onTagClick" />

      <section class="faq-section" v-if="article.faq && article.faq.length">
        <h2>FAQ</h2>
        <div class="faq-item" v-for="(item, idx) in article.faq" :key="idx">
          <div class="faq-question">{{ item.question }}</div>
          <div class="faq-answer">{{ item.answer }}</div>
        </div>
      </section>

      <RelatedArticles v-if="!isTech" :article="article" />

      <PopularArticles :limit="3" sort="likes" :title="''" />

      <SapeBlock :site="site" position="article-bottom" />
    </article>
    <div v-else class="article-shell article-empty">{{ loadingLabel }}</div>
  </div>
</template>

<script setup>
import { computed, defineAsyncComponent } from 'vue'
import { useRoute, useNuxtApp, useAsyncData, useHead, navigateTo } from '#app'
import SapeBlock from '@/components/SapeBlock.vue'
import LikeButton from '@/components/LikeButton.vue'
import Breadcrumbs from '@/components/Breadcrumbs.vue'
import RelatedArticles from '@/components/RelatedArticles.vue'
import TableOfContents from '@/components/TableOfContents.vue'
import PopularArticles from '@/components/PopularArticles.vue'
import { formatArticleDate } from '@/composables/article-date'

const route = useRoute()
const slug = route.params.slug

const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)

// Лайки убраны на био-сайтах (bio и bio-localhost).
const showLikes = computed(() => !['bio', 'bio-localhost'].includes(String(nuxtApp.$siteTopic || '')))

// Диспетчер блоков перелинковки по topic сайта (тот же паттерн, что у pages/category).
const topicArticleLinkPages = import.meta.glob('../../components/topic/*/*ArticleLinks.vue')
const topic = computed(() => String(nuxtApp.$siteTopic || site.value?.topic || '').toLowerCase())
const isTech = computed(() => topic.value === 'tech')
const topicArticleLinks = computed(() => {
  const key = Object.keys(topicArticleLinkPages).find((k) => k.startsWith(`../../components/topic/${topic.value}/`))
  return key ? defineAsyncComponent(topicArticleLinkPages[key]) : null
})

const loadingLabel = 'Загрузка статьи…'

function normalizeFaq(faq) {
  if (!Array.isArray(faq)) return []
  return faq
    .map((item) => ({
      question: String(item?.question ?? item?.q ?? '').trim(),
      answer: String(item?.answer ?? item?.a ?? '').trim(),
    }))
    .filter((item) => item.question && item.answer)
}

function mergeArticle(base, translation) {
  if (!base && !translation) return null
  const merged = { ...(base || {}), ...(translation || {}) }
  merged.slug = base?.slug || slug
  merged.sections = translation?.sections?.length ? translation.sections : base?.sections || []
  const translatedFaq = normalizeFaq(translation?.faq)
  merged.faq = translatedFaq.length ? translatedFaq : normalizeFaq(base?.faq)
  merged.datePublished = translation?.datePublished || base?.datePublished || ''
  merged.dateModified = translation?.dateModified || base?.dateModified || merged.datePublished || ''
  // Пустой массив тегов в переводе не должен затирать теги базовой статьи.
  if (!Array.isArray(translation?.tags) || !translation.tags.length) {
    merged.tags = base?.tags || []
  }
  return merged
}

// Загрузка статьи: на сервере — из БД, на клиенте — через API /api/article.
// useAsyncData кладёт результат в payload.data, поэтому при гидрации
// повторный запрос не выполняется. Хост берём из плагина сайта.
const { data: articleData } = useAsyncData(
  `article-${slug}`,
  async () => {
    if (import.meta.server) {
      const { loadArticleForHost } = await import('../../server/utils/site-db')
      const { base, translation } = await loadArticleForHost(
        nuxtApp.$siteHost || '',
        slug,
      )
      return mergeArticle(base, translation)
    }

    const { base, translation } = await $fetch(
      `/api/article/${encodeURIComponent(slug)}`,
      { query: { host: nuxtApp.$siteHost || undefined } },
    ).catch(() => ({ base: null, translation: null }))
    return mergeArticle(base, translation)
  },
  {
    server: true,
    // Гидрация: берём статью из payload SSR. SPA-переход: ключа нет — идёт запрос.
    getCachedData: (key) =>
      nuxtApp.payload.data[key] ?? nuxtApp.static?.data?.[key],
  }
)

const article = computed(() => articleData.value || null)

// Track page view on mount
import { onMounted } from 'vue'
onMounted(() => {
  if (article.value) {
    $fetch('/api/views', { method: 'POST', body: { slug } }).catch(() => {})
  }
})

const siteUrl = computed(() => {
  const canonical = site.value?.canonicalUrl
  if (canonical) return canonical
  if (typeof window !== 'undefined') return window.location.origin
  return ''
})

const articleUrl = computed(() => siteUrl.value + `/article/${slug}`)
const articleImage = computed(() => {
  const img = article.value?.image || '/assets/hero.svg'
  if (img.startsWith('http')) return img
  return siteUrl.value + img
})

const articleSchema = computed(() => {
  const art = article.value
  if (!art) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: art.title,
    description: art.seoDescription || art.excerpt || '',
    image: articleImage.value,
    ...(art.datePublished ? { datePublished: art.datePublished } : {}),
    ...(art.dateModified ? { dateModified: art.dateModified } : art.datePublished ? { dateModified: art.datePublished } : {}),
    author: {
      '@type': 'Organization',
      name: site.value?.brand || 'WebSmile',
    },
    publisher: {
      '@type': 'Organization',
      name: site.value?.brand || 'WebSmile',
      logo: {
        '@type': 'ImageObject',
        url: articleImage.value,
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': articleUrl.value,
    },
  }
})

const breadcrumbSchema = computed(() => {
  const art = article.value
  if (!art) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Главная',
        item: siteUrl.value + '/',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: art.categoryLabel || 'Статьи',
        item: siteUrl.value + '/catalog',
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: art.title,
        item: articleUrl.value,
      },
    ],
  }
})

const faqSchema = computed(() => {
  const art = article.value
  if (!art?.faq?.length) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: art.faq.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  }
})

useHead(() => {
  const art = article.value
  if (!art) return {}
  const schemas = [articleSchema.value, breadcrumbSchema.value, faqSchema.value].filter(Boolean)
  return {
    title: art.seoTitle || art.title,
    link: [
      { rel: 'canonical', href: articleUrl.value },
    ],
    meta: [
      {
        name: 'description',
        content: art.seoDescription || art.excerpt || '',
      },
      // Open Graph
      { property: 'og:type', content: 'article' },
      { property: 'og:title', content: art.title },
      { property: 'og:description', content: art.seoDescription || art.excerpt || '' },
      { property: 'og:url', content: articleUrl.value },
      { property: 'og:image', content: articleImage.value },
      // Twitter Cards
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: art.title },
      { name: 'twitter:description', content: art.seoDescription || art.excerpt || '' },
      { name: 'twitter:image', content: articleImage.value },
    ],
    script: schemas.map((s) => ({
      type: 'application/ld+json',
      innerHTML: JSON.stringify(s),
    })),
  }
})

const relatedArticles = computed(() => {
  const art = article.value
  if (!art) return []
  const translations = site.value?.articleTranslations || {}
  const allSlugs = Object.keys(translations).filter((s) => s !== slug)
  // Prefer same category, then fill with others
  const sameCat = allSlugs.filter((s) => translations[s]?.category === art.category)
  const others = allSlugs.filter((s) => translations[s]?.category !== art.category)
  const ordered = [...sameCat, ...others].slice(0, 3)
  return ordered.map((s) => ({
    slug: s,
    title: translations[s]?.title || s,
    categoryLabel: translations[s]?.categoryLabel || '',
  }))
})

function onTagClick(tag) {
  navigateTo(`/tag/${encodeURIComponent(tag)}`)
}

const renderedBody = computed(() => {
  const art = article.value
  if (!art) return ''
  const sections = art.sections || []
  const images = art.images || []
  let html = ''
  let secIdx = 0
  for (const section of sections) {
    if (section.heading) {
      const headingId = `h-${secIdx}`
      html += `<h2 id="${headingId}">${escapeHtml(section.heading)}</h2>`
    }
    for (const p of section.paragraphs || []) {
      // Allow HTML in paragraphs that contain links (e.g. "Смежные темы:")
      if (/<a\s/i.test(p)) {
        html += `<p>${p}</p>`
      } else {
        html += `<p>${escapeHtml(p)}</p>`
      }
    }
    if (section.list && section.list.length) {
      html += '<ul>'
      for (const item of section.list) {
        html += `<li>${escapeHtml(item)}</li>`
      }
      html += '</ul>'
    }
    if (section.note) {
      html += `<div class="note">${escapeHtml(section.note)}</div>`
    }
    // Insert inner images after 2nd and 4th sections
    secIdx++
    if (secIdx === 2 && images[0]) {
      html += `<figure class="article-inner-image"><img src="${images[0].url}" alt="${escapeHtml(images[0].alt || '')}" loading="lazy" /></figure>`
    }
    if (secIdx === 4 && images[1]) {
      html += `<figure class="article-inner-image"><img src="${images[1].url}" alt="${escapeHtml(images[1].alt || '')}" loading="lazy" /></figure>`
    }
  }
  return html
})

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}
</script>

<style scoped>
.article-page {
  padding: 40px 0;
}
.article-shell {
  max-width: 760px;
  margin: 0 auto;
  background: var(--ds-paper);
  border-radius: var(--ds-radius-lg);
  box-shadow: var(--ds-shadow);
  overflow: hidden;
}
.article-shell.article-empty {
  padding: 40px;
  text-align: center;
  color: var(--ds-muted);
}
.article-header {
  padding: 36px 28px 24px;
  text-align: center;
}
.article-kicker {
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  color: var(--ds-accent);
  font-weight: 700;
  display: block;
  margin-bottom: 12px;
}
.article-title {
  font-family: var(--ds-display);
  font-size: clamp(28px, 5vw, 44px);
  line-height: 1.15;
  margin: 0 0 16px;
  color: var(--ds-ink);
}
.article-excerpt {
  font-size: 17px;
  color: var(--ds-muted);
  margin: 0 0 20px;
  line-height: 1.7;
}
.article-meta {
  display: flex;
  justify-content: center;
  gap: 16px;
  font-size: 13px;
  color: var(--ds-muted);
  margin-bottom: 24px;
}
.article-image {
  width: 100%;
  max-width: 760px;
  height: auto;
  border-radius: var(--ds-radius-lg);
  display: block;
  margin: 0 auto 8px;
  box-shadow: var(--ds-shadow);
}
.article-inner-image {
  margin: 28px 0;
  text-align: center;
}
.article-inner-image img {
  width: 100%;
  max-width: 680px;
  height: auto;
  border-radius: var(--ds-radius);
  box-shadow: var(--ds-shadow);
  display: block;
  margin: 0 auto;
}
.article-content {
  padding: 8px 28px 40px;
  font-size: 17px;
  line-height: 1.8;
  color: var(--ds-ink);
}
.article-content :deep(h2) {
  font-family: var(--ds-display);
  font-size: 26px;
  margin: 40px 0 16px;
  color: var(--ds-ink);
}
.article-content :deep(p) {
  margin: 0 0 18px;
}
.article-content :deep(ul) {
  margin: 12px 0 24px;
  padding-left: 24px;
}
.article-content :deep(li) {
  margin-bottom: 8px;
}
.article-content :deep(.note) {
  background: var(--ds-accent-soft);
  border-radius: var(--ds-radius);
  padding: 20px;
  margin: 32px 0;
  font-size: 15px;
}
.faq-section {
  margin: 16px 28px 48px;
}
.faq-section h2 {
  font-family: var(--ds-display);
  font-size: 24px;
  margin-bottom: 20px;
  color: var(--ds-ink);
}
.faq-item {
  border-bottom: 1px solid var(--ds-line);
  padding: 20px 0;
}
.faq-question {
  font-weight: 600;
  font-size: 17px;
  margin-bottom: 8px;
  color: var(--ds-ink);
}
.faq-answer {
  font-size: 16px;
  color: var(--ds-muted);
  line-height: 1.7;
}
.related-section {
  margin: 16px 28px 48px;
}
.related-section h2 {
  font-family: var(--ds-display);
  font-size: 24px;
  margin-bottom: 20px;
  color: var(--ds-ink);
}
.related-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}
.related-card {
  display: block;
  padding: 20px;
  background: var(--ds-paper);
  border: 1px solid var(--ds-line);
  border-radius: var(--ds-radius);
  text-decoration: none;
  color: var(--ds-ink);
  transition: border-color 0.2s, transform 0.2s;
}
.related-card:hover {
  border-color: var(--ds-accent);
  transform: translateY(-2px);
}
.related-category {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--ds-accent);
  font-weight: 700;
}
.related-card h3 {
  font-size: 16px;
  margin: 8px 0 0;
  line-height: 1.4;
  color: var(--ds-ink);
}
@media (max-width: 640px) {
  .article-header {
    padding: 28px 18px 20px;
  }
  .article-content {
    padding: 0 18px 32px;
  }
  .faq-section {
    margin: 16px 18px 36px;
  }
}
</style>

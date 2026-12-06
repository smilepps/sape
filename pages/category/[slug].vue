<template>
  <div class="category-page">
    <div class="shell category-shell">
      <div class="category-head">
        <a class="category-back" href="/">← {{ ui.backHome }}</a>
        <h1 class="category-title">{{ category?.label }}</h1>
        <p v-if="category?.description" class="category-description">{{ category.description }}</p>
      </div>

      <div v-if="articles.length" class="article-grid">
        <article v-for="article in articles" :key="article.slug" class="article-card">
          <a class="article-card-image-link" :href="`/article/${article.slug}`">
            <img
              class="article-card-image"
              :src="article.image || '/assets/hero.svg'"
              :alt="article.title"
              loading="lazy"
            />
          </a>
          <div class="article-card-body">
            <div class="article-card-meta">{{ article.categoryLabel }}</div>
            <h3 class="article-card-title">
              <a :href="`/article/${article.slug}`">{{ article.title }}</a>
            </h3>
            <p class="article-card-excerpt">{{ article.excerpt }}</p>
            <a class="article-card-read" :href="`/article/${article.slug}`">
              {{ ui.readMore }} →
            </a>
          </div>
        </article>
      </div>

      <p v-else class="category-empty">{{ ui.empty }}</p>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useNuxtApp } from '#app'

const route = useRoute()
const slug = String(route.params.slug || '')

const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)
const lang = computed(() => site.value?.lang || 'en')

const UI = {
  en: { backHome: 'Home', readMore: 'Read article', empty: 'There are no articles in this section yet.' },
  ru: { backHome: 'На главную', readMore: 'Читать статью', empty: 'В этом разделе пока нет статей.' },
  es: { backHome: 'Inicio', readMore: 'Leer artículo', empty: 'Todavía no hay artículos en esta sección.' },
  de: { backHome: 'Startseite', readMore: 'Artikel lesen', empty: 'In diesem Bereich gibt es noch keine Artikel.' },
  fr: { backHome: 'Accueil', readMore: 'Lire l’article', empty: 'Cette rubrique ne contient pas encore d’articles.' },
  zh: { backHome: '首页', readMore: '阅读文章', empty: '此栏目暂无文章。' },
  ja: { backHome: 'ホーム', readMore: '記事を読む', empty: 'このセクションにはまだ記事がありません。' },
}
const ui = computed(() => UI[lang.value] || UI.en)

const category = computed(() => {
  const categories = site.value?.categories || site.value?.groups || []
  const decoded = decodeURIComponent(slug)
  return (
    categories.find((item) => item.id === decoded || item.label === decoded) || {
      id: decoded,
      label: decoded,
    }
  )
})

const articles = computed(() => {
  const translations = site.value?.articleTranslations || {}
  const wantedId = String(category.value.id || '').toLowerCase()
  const wantedLabel = String(category.value.label || '').toLowerCase()

  return Object.entries(translations)
    .filter(([, article]) => {
      if (article?.hidden === true) return false
      const articleId = String(article?.category || '').toLowerCase()
      const articleLabel = String(article?.categoryLabel || '').toLowerCase()
      return articleId === wantedId || articleLabel === wantedLabel
    })
    .map(([articleSlug, article]) => ({
      slug: articleSlug,
      title: article.title || articleSlug,
      excerpt: article.excerpt || '',
      categoryLabel: article.categoryLabel || category.value.label,
      image: article.image || '/assets/hero.svg',
    }))
})
</script>

<style scoped>
.category-page {
  padding: 36px 0 64px;
}
.category-shell {
  max-width: 1120px;
}
.category-head {
  margin-bottom: 28px;
}
.category-back {
  display: inline-block;
  font-size: 13px;
  color: var(--ds-accent);
  margin-bottom: 12px;
}
.category-title {
  font-family: var(--ds-display);
  font-size: clamp(28px, 4vw, 40px);
  margin: 0 0 8px;
  color: var(--ds-ink);
}
.category-description {
  color: var(--ds-muted);
  margin: 0;
  max-width: 720px;
}
.article-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 22px;
}
.article-card {
  padding: 0;
  overflow: hidden;
}
.article-card-image-link {
  display: block;
}
.article-card-image {
  margin: 0;
  border-radius: 0;
  height: 180px;
}
.article-card-body {
  padding: 18px 20px 22px;
}
.article-card-title a {
  color: inherit;
}
.article-card-title a:hover {
  color: var(--ds-accent);
}
.category-empty {
  color: var(--ds-muted);
  padding: 24px 0;
}
</style>

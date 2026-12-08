<template>
  <component :is="categoryComponent" v-if="categoryComponent" />
  <div v-else class="category-page">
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

      <nav v-if="otherCategories.length" class="related-cats" aria-label="Смежные разделы">
        <h2 class="related-cats-title">Смежные разделы</h2>
        <div class="related-cats-list">
          <a
            v-for="cat in otherCategories"
            :key="cat.id"
            class="related-cat-link"
            :href="`/category/${cat.id}`"
          >
            {{ cat.label }}
            <span v-if="cat.count" class="related-cat-count">{{ cat.count }}</span>
          </a>
        </div>
      </nav>

      <PopularArticles :limit="3" title="Читайте также" sort="likes" />
    </div>
  </div>
</template>

<script setup>
import { computed, defineAsyncComponent } from 'vue'
import { useRoute, useNuxtApp } from '#app'
import PopularArticles from '@/components/PopularArticles.vue'

const route = useRoute()
const slug = String(route.params.slug || '')

const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)

// Per-topic category page resolution (mirrors pages/index.vue Home dispatch):
// each site owns its own category design file: one design file = one site.
const topicCategoryPages = import.meta.glob('../../components/topic/*/*Category.vue')
const topic = computed(() => String(nuxtApp.$siteTopic || site.value?.topic || '').toLowerCase())
const categoryComponent = computed(() => {
  const prefix = `../../components/topic/${topic.value}/`
  const key = Object.keys(topicCategoryPages).find((k) => k.startsWith(prefix))
  return key ? defineAsyncComponent(topicCategoryPages[key]) : null
})

const UI = {
backHome: 'На главную', readMore: 'Читать статью', empty: 'В этом разделе пока нет статей.'
}
const ui = computed(() => UI)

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
    .sort((a, b) => String(b.slug).localeCompare(String(a.slug)))
})

const otherCategories = computed(() => {
  const categories = site.value?.categories || []
  const currentId = String(category.value.id || '')
  const translations = site.value?.articleTranslations || {}
  return categories
    .filter((cat) => String(cat.id || cat.label) !== currentId)
    .map((cat) => {
      const id = String(cat.id || cat.label).toLowerCase()
      const label = String(cat.label || '').toLowerCase()
      const count = Object.values(translations).filter((a) => {
        if (a?.hidden === true) return false
        return String(a?.category || '').toLowerCase() === id
          || String(a?.categoryLabel || '').toLowerCase() === label
      }).length
      return { id: cat.id || cat.label, label: cat.label, count }
    })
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
.related-cats {
  margin-top: 40px;
  padding-top: 24px;
  border-top: 1px solid var(--ds-line);
}
.related-cats-title {
  font-family: var(--ds-display);
  font-size: 20px;
  margin: 0 0 14px;
  color: var(--ds-ink);
}
.related-cats-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.related-cat-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  border: 1px solid var(--ds-line);
  border-radius: 999px;
  font-size: 14px;
  color: var(--ds-ink);
  text-decoration: none;
  transition: border-color 0.15s, color 0.15s;
}
.related-cat-link:hover {
  border-color: var(--ds-accent);
  color: var(--ds-accent);
}
.related-cat-count {
  font-size: 12px;
  color: var(--ds-muted);
}
</style>

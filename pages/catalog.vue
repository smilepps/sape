<template>
  <div class="catalog-page">
    <div class="shell catalog-shell">
      <header class="catalog-head">
        <h1 class="page-title">{{ ui.catalogTitle }}</h1>
      </header>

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

      <p v-else class="catalog-empty">{{ ui.catalogEmpty }}</p>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useUi } from '@/composables/useUi'

const { site, ui } = useUi()

const articles = computed(() => {
  const translations = site.value?.articleTranslations || {}
  const featured = Array.isArray(site.value?.featuredArticles)
    ? site.value.featuredArticles
    : []

  const slugs = [
    ...featured.filter((slug) => translations[slug] && translations[slug].hidden !== true),
    ...Object.keys(translations).filter(
      (slug) => !featured.includes(slug) && translations[slug]?.hidden !== true
    ),
  ]

  return slugs.map((slug) => {
    const article = translations[slug] || {}
    return {
      slug,
      title: article.title || slug,
      excerpt: article.excerpt || '',
      categoryLabel: article.categoryLabel || article.topicLabel || '',
      image: article.image || '/assets/hero.svg',
    }
  })
})
</script>

<style scoped>
.catalog-page {
  padding: 36px 0 64px;
}
.catalog-shell {
  max-width: 1120px;
}
.catalog-head {
  margin-bottom: 28px;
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
.catalog-empty {
  color: var(--ds-muted);
  padding: 24px 0;
}
</style>

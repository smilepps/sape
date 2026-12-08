<template>
  <div class="tag-page">
    <div class="shell tag-shell">
      <header class="tag-head">
        <h1 class="page-title">{{ tagTitle }}</h1>
        <p class="tag-description">{{ tagDescription }}</p>
      </header>

      <div v-if="articles.length" class="article-grid">
        <article
          v-for="article in articles"
          :key="article.slug"
          class="article-card"
        >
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

      <p v-else class="catalog-empty">
        Статьи с тегом «{{ tag }}» пока не найдены.
      </p>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useNuxtApp, useAsyncData } from '#app'

const route = useRoute()
const tag = route.params.tag
const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)
const { ui } = useUi()

const { data: tagData } = useAsyncData(
  `tag-${tag}`,
  () => {
    const host = site.value?.domain || nuxtApp.$siteHost || ''
    return $fetch(`/api/articles-by-tag/${encodeURIComponent(tag)}`, {
      query: { host },
    })
  },
  { server: true },
)

const articles = computed(() => tagData.value?.articles || [])
const total = computed(() => tagData.value?.total || 0)

const tagTitle = computed(() => `Тег «${tag}» · ${total.value} статей`)
const tagDescription = computed(() =>
  total.value
    ? `Все статьи сайта с тегом «${tag}» (${total.value} шт.)`
    : `Статьи с тегом «${tag}» не найдены.`,
)
</script>

<style scoped>
.tag-shell {
  max-width: 1120px;
  margin: 0 auto;
  padding: 32px 20px;
}
.tag-head {
  margin-bottom: 32px;
}
.page-title {
  font-family: var(--ds-display, 'Fraunces', Georgia, serif);
  font-size: clamp(28px, 4vw, 40px);
  margin: 0 0 8px;
  color: var(--ds-ink, #111827);
}
.tag-description {
  margin: 0;
  color: var(--ds-muted, #6b7280);
  font-size: 15px;
  line-height: 1.6;
}
.article-grid {
  display: grid;
  gap: 20px;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
}
.article-card {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--ds-line, #e5e7eb);
  border-radius: var(--ds-radius, 8px);
  background: var(--ds-paper, #ffffff);
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.2s;
}
.article-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--ds-shadow, 0 4px 16px rgba(0,0,0,.06));
}
.article-card-image-link {
  display: block;
}
.article-card-image {
  width: 100%;
  height: 180px;
  object-fit: cover;
}
.article-card-body {
  padding: 16px 18px 18px;
}
.article-card-meta {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--ds-accent, #2563eb);
  font-weight: 600;
  margin-bottom: 8px;
}
.article-card-title {
  margin: 0 0 10px;
  font-size: 17px;
  line-height: 1.4;
  color: var(--ds-ink, #111827);
}
.article-card-title a {
  color: inherit;
  text-decoration: none;
}
.article-card-title a:hover {
  color: var(--ds-accent, #2563eb);
}
.article-card-excerpt {
  margin: 0 0 14px;
  font-size: 14px;
  line-height: 1.6;
  color: var(--ds-muted, #6b7280);
}
.article-card-read {
  font-size: 14px;
  font-weight: 600;
  color: var(--ds-accent, #2563eb);
  text-decoration: none;
}
.article-card-read:hover {
  text-decoration: underline;
}
.catalog-empty {
  margin-top: 32px;
  font-size: 16px;
  color: var(--ds-muted, #6b7280);
  text-align: center;
}
</style>

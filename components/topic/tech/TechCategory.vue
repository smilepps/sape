<script setup>
// one file one site: web-smile.ru (topic=tech); unique category design; no cross-site reuse
import { computed } from 'vue'
import { useRoute, useNuxtApp } from '#app'
import PopularArticles from '@/components/PopularArticles.vue'

const route = useRoute()
const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)

const slug = computed(() => {
  try { return decodeURIComponent(String(route.params.slug || '')) }
  catch { return String(route.params.slug || '') }
})

const category = computed(() => {
  const categories = site.value?.categories || site.value?.groups || []
  const wanted = slug.value.toLowerCase()
  return categories.find((item) =>
    String(item.id || '').toLowerCase() === wanted || String(item.label || '').toLowerCase() === wanted,
  ) || { id: slug.value, label: slug.value }
})

const translations = computed(() => site.value?.articleTranslations || {})

function matchesCategory(article) {
  if (article?.hidden === true) return false
  const wantedId = String(category.value.id || '').toLowerCase()
  const wantedLabel = String(category.value.label || '').toLowerCase()
  return String(article?.category || '').toLowerCase() === wantedId
    || String(article?.categoryLabel || '').toLowerCase() === wantedLabel
}

function fmtDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(d)
}

function articleDate(article) {
  return article.dateModified || article.datePublished || ''
}

const articles = computed(() =>
  Object.entries(translations.value)
    .filter(([, article]) => matchesCategory(article))
    .map(([articleSlug, article]) => ({
      slug: articleSlug,
      title: article.title || articleSlug,
      excerpt: article.excerpt || '',
      image: article.image || '/assets/hero.svg',
      date: fmtDate(articleDate(article)),
      sortKey: articleDate(article) || String(articleSlug),
    }))
    .sort((a, b) => (a.sortKey < b.sortKey ? 1 : -1)),
)

const lead = computed(() => articles.value[0] || null)
const rest = computed(() => articles.value.slice(1))

const lastUpdated = computed(() => articles.value[0]?.date || '')

const sectionTags = computed(() => {
  const counter = new Map()
  for (const [, article] of Object.entries(translations.value)) {
    if (!matchesCategory(article)) continue
    for (const tag of Array.isArray(article.tags) ? article.tags : []) {
      const key = String(tag || '').trim()
      if (!key) continue
      counter.set(key, (counter.get(key) || 0) + 1)
    }
  }
  return [...counter.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 14)
    .map(([tag, count]) => ({ tag, count }))
})

const latestAcrossSite = computed(() =>
  Object.entries(translations.value)
    .filter(([, article]) => article?.hidden !== true)
    .map(([articleSlug, article]) => ({
      slug: articleSlug,
      title: article.title || articleSlug,
      categoryLabel: article.categoryLabel || article.category || '',
      date: fmtDate(articleDate(article)),
      sortKey: articleDate(article) || String(articleSlug),
    }))
    .sort((a, b) => (a.sortKey < b.sortKey ? 1 : -1))
    .slice(0, 8),
)

const otherSections = computed(() => {
  const categories = site.value?.categories || site.value?.groups || []
  const currentId = String(category.value.id || '').toLowerCase()
  const currentLabel = String(category.value.label || '').toLowerCase()
  return categories
    .filter((cat) =>
      String(cat.id || cat.label || '').toLowerCase() !== currentId
      && String(cat.label || '').toLowerCase() !== currentLabel)
    .map((cat) => {
      const id = String(cat.id || cat.label || '').toLowerCase()
      const label = String(cat.label || '').toLowerCase()
      const catArticles = Object.entries(translations.value)
        .filter(([, article]) => {
          if (article?.hidden === true) return false
          return String(article?.category || '').toLowerCase() === id
            || String(article?.categoryLabel || '').toLowerCase() === label
        })
        .map(([articleSlug, article]) => ({
          slug: articleSlug,
          title: article.title || articleSlug,
          sortKey: articleDate(article) || String(articleSlug),
        }))
        .sort((a, b) => (a.sortKey < b.sortKey ? 1 : -1))
      return {
        id: cat.id || cat.label,
        label: cat.label,
        count: catArticles.length,
        latest: catArticles[0] || null,
      }
    })
    .filter((sec) => sec.count > 0)
})

function pad(n) {
  return String(n).padStart(2, '0')
}

function plural(n, one, few, many) {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}
</script>

<template>
  <div class="tech-category">
    <nav class="crumbs" aria-label="Хлебные крошки">
      <a href="/">Главная</a>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{{ category.label }}</span>
    </nav>

    <header class="sec-head">
      <div class="sec-head-main">
        <h1 class="sec-title">{{ category.label }}</h1>
        <p v-if="category.description" class="sec-description">{{ category.description }}</p>
        <p class="sec-meta">
          <strong>{{ articles.length }}</strong>
          {{ plural(articles.length, 'материал', 'материала', 'материалов') }}
          <template v-if="lastUpdated"> · обновлено {{ lastUpdated }}</template>
        </p>
      </div>
      <a class="sec-catalog-link" href="/catalog">Весь каталог журнала →</a>
    </header>

    <div v-if="lead" class="lead-article">
      <a class="lead-image-link" :href="`/article/${lead.slug}`">
        <img class="lead-image" :src="lead.image" :alt="lead.title" />
      </a>
      <div class="lead-body">
        <span class="lead-kicker">Свежий материал раздела</span>
        <h2 class="lead-title"><a :href="`/article/${lead.slug}`">{{ lead.title }}</a></h2>
        <p v-if="lead.excerpt" class="lead-excerpt">{{ lead.excerpt }}</p>
        <a class="lead-read" :href="`/article/${lead.slug}`">Читать статью →</a>
      </div>
    </div>

    <section v-if="rest.length" class="sec-index">
      <h2 class="block-title">Все материалы раздела</h2>
      <ol class="index-list">
        <li v-for="(article, i) in rest" :key="article.slug" class="index-row">
          <span class="index-num" aria-hidden="true">{{ pad(i + 2) }}</span>
          <div class="index-body">
            <a class="index-title" :href="`/article/${article.slug}`">{{ article.title }}</a>
            <p v-if="article.excerpt" class="index-excerpt">{{ article.excerpt }}</p>
            <span v-if="article.date" class="index-date">{{ article.date }}</span>
          </div>
          <a class="index-go" :href="`/article/${article.slug}`" :aria-label="`Открыть: ${article.title}`">→</a>
        </li>
      </ol>
    </section>

    <p v-if="!articles.length" class="sec-empty">
      В разделе пока нет материалов. Посмотрите
      <a href="/catalog">каталог журнала</a> или выберите другой раздел ниже.
    </p>

    <section v-if="sectionTags.length" class="sec-tags">
      <h2 class="block-title">Темы раздела</h2>
      <div class="tags-row">
        <a
          v-for="t in sectionTags"
          :key="t.tag"
          class="tag-link"
          :href="`/tag/${encodeURIComponent(t.tag)}`"
        >{{ t.tag }}<span class="tag-n">{{ t.count }}</span></a>
      </div>
    </section>

    <section class="sec-latest">
      <h2 class="block-title">Свежие публикации журнала</h2>
      <ul class="latest-list">
        <li v-for="article in latestAcrossSite" :key="article.slug" class="latest-row">
          <a class="latest-title" :href="`/article/${article.slug}`">{{ article.title }}</a>
          <span class="latest-meta">
            <a v-if="article.categoryLabel" class="latest-cat" :href="`/category/${encodeURIComponent(article.categoryLabel)}`">{{ article.categoryLabel }}</a>
            <span v-if="article.date" class="latest-date">{{ article.date }}</span>
          </span>
        </li>
      </ul>
    </section>

    <section v-if="otherSections.length" class="sec-sections">
      <h2 class="block-title">Другие разделы журнала</h2>
      <div class="sections-grid">
        <div v-for="sec in otherSections" :key="sec.id" class="section-cell">
          <a class="section-cell-link" :href="`/category/${encodeURIComponent(sec.id)}`">
            {{ sec.label }} <span class="section-cell-count">{{ sec.count }}</span>
          </a>
          <a v-if="sec.latest" class="section-cell-latest" :href="`/article/${sec.latest.slug}`">
            {{ sec.latest.title }}
          </a>
        </div>
      </div>
    </section>

    <PopularArticles :limit="3" title="Читайте также" sort="likes" />
  </div>
</template>

<style scoped>
.tech-category {
  max-width: 1120px;
  margin: 0 auto;
  padding: 28px 20px 64px;
}

.crumbs {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--ds-muted, #6b7280);
  margin-bottom: 22px;
}
.crumbs a {
  color: var(--ds-muted, #6b7280);
  text-decoration: none;
  border-bottom: 1px solid transparent;
  transition: color 160ms cubic-bezier(0.2, 0, 0, 1), border-color 160ms cubic-bezier(0.2, 0, 0, 1);
}
.crumbs a:hover {
  color: var(--ds-ink, #1a1a2e);
  border-bottom-color: var(--ds-line, #e8e4df);
}
.crumbs a:focus-visible {
  outline: 2px solid var(--ds-accent, #7c3aed);
  outline-offset: 2px;
}

.sec-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
  padding-bottom: 22px;
  border-bottom: 2px solid var(--ds-ink, #1a1a2e);
  margin-bottom: 30px;
}
.sec-title {
  font-family: var(--ds-display, Georgia, serif);
  font-size: clamp(30px, 4.5vw, 44px);
  line-height: 1.06;
  letter-spacing: -0.025em;
  margin: 0 0 10px;
  color: var(--ds-ink, #1a1a2e);
}
.sec-description {
  margin: 0 0 10px;
  max-width: 640px;
  color: var(--ds-muted, #6b7280);
  line-height: 1.65;
}
.sec-meta {
  margin: 0;
  font-size: 13px;
  color: var(--ds-muted, #6b7280);
  font-variant-numeric: tabular-nums;
}
.sec-meta strong {
  color: var(--ds-ink, #1a1a2e);
  font-family: var(--ds-mono, monospace);
}
.sec-catalog-link {
  font-size: 14px;
  font-weight: 600;
  color: var(--ds-accent, #7c3aed);
  text-decoration: none;
  white-space: nowrap;
}
.sec-catalog-link:hover {
  text-decoration: underline;
}
.sec-catalog-link:focus-visible {
  outline: 2px solid var(--ds-accent, #7c3aed);
  outline-offset: 2px;
}

.lead-article {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  gap: 34px;
  align-items: center;
  margin-bottom: 44px;
}
.lead-image-link {
  display: block;
}
.lead-image {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 10px;
  border: 1px solid var(--ds-line, #e8e4df);
}
.lead-kicker {
  display: inline-block;
  font-family: var(--ds-mono, monospace);
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ds-accent, #7c3aed);
  margin-bottom: 12px;
}
.lead-title {
  font-family: var(--ds-display, Georgia, serif);
  font-size: clamp(22px, 2.6vw, 30px);
  line-height: 1.2;
  letter-spacing: -0.02em;
  margin: 0 0 14px;
}
.lead-title a {
  color: var(--ds-ink, #1a1a2e);
  text-decoration: none;
  transition: color 160ms cubic-bezier(0.2, 0, 0, 1);
}
.lead-title a:hover {
  color: var(--ds-accent, #7c3aed);
}
.lead-excerpt {
  margin: 0 0 18px;
  color: var(--ds-muted, #6b7280);
  line-height: 1.7;
}
.lead-read {
  font-weight: 600;
  font-size: 15px;
  color: var(--ds-accent, #7c3aed);
  text-decoration: none;
}
.lead-read:hover {
  text-decoration: underline;
}

.block-title {
  font-family: var(--ds-display, Georgia, serif);
  font-size: 22px;
  letter-spacing: -0.015em;
  margin: 0 0 16px;
  color: var(--ds-ink, #1a1a2e);
}

.index-list {
  list-style: none;
  margin: 0 0 44px;
  padding: 0;
}
.index-row {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) 32px;
  gap: 14px;
  align-items: baseline;
  padding: 18px 0;
  border-top: 1px solid var(--ds-line, #e8e4df);
}
.index-row:last-child {
  border-bottom: 1px solid var(--ds-line, #e8e4df);
}
.index-num {
  font-family: var(--ds-mono, monospace);
  font-size: 13px;
  color: var(--ds-muted, #6b7280);
  font-variant-numeric: tabular-nums;
}
.index-title {
  display: inline-block;
  font-size: 17px;
  font-weight: 600;
  line-height: 1.35;
  color: var(--ds-ink, #1a1a2e);
  text-decoration: none;
  transition: color 160ms cubic-bezier(0.2, 0, 0, 1);
}
.index-title:hover {
  color: var(--ds-accent, #7c3aed);
}
.index-title:focus-visible {
  outline: 2px solid var(--ds-accent, #7c3aed);
  outline-offset: 2px;
}
.index-excerpt {
  margin: 6px 0 0;
  font-size: 14px;
  line-height: 1.6;
  color: var(--ds-muted, #6b7280);
  max-width: 640px;
}
.index-date {
  display: inline-block;
  margin-top: 6px;
  font-family: var(--ds-mono, monospace);
  font-size: 12px;
  color: var(--ds-muted, #6b7280);
  font-variant-numeric: tabular-nums;
}
.index-go {
  color: var(--ds-accent, #7c3aed);
  text-decoration: none;
  font-size: 18px;
  justify-self: end;
}
.index-go:focus-visible {
  outline: 2px solid var(--ds-accent, #7c3aed);
  outline-offset: 2px;
}

.sec-empty {
  padding: 24px 0;
  color: var(--ds-muted, #6b7280);
}
.sec-empty a {
  color: var(--ds-accent, #7c3aed);
}

.sec-tags {
  margin-bottom: 44px;
}
.tags-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.tag-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border: 1px solid var(--ds-line, #e8e4df);
  border-radius: 999px;
  font-size: 14px;
  color: var(--ds-ink, #1a1a2e);
  text-decoration: none;
  transition: border-color 160ms cubic-bezier(0.2, 0, 0, 1), color 160ms cubic-bezier(0.2, 0, 0, 1);
}
.tag-link:hover {
  border-color: var(--ds-accent, #7c3aed);
  color: var(--ds-accent, #7c3aed);
}
.tag-link:focus-visible {
  outline: 2px solid var(--ds-accent, #7c3aed);
  outline-offset: 2px;
}
.tag-n {
  font-family: var(--ds-mono, monospace);
  font-size: 11px;
  color: var(--ds-muted, #6b7280);
  font-variant-numeric: tabular-nums;
}

.sec-latest {
  margin-bottom: 44px;
}
.latest-list {
  list-style: none;
  margin: 0;
  padding: 0;
  columns: 2;
  column-gap: 36px;
}
.latest-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 14px;
  padding: 10px 0;
  border-bottom: 1px solid var(--ds-line, #e8e4df);
  break-inside: avoid;
}
.latest-title {
  font-size: 15px;
  line-height: 1.4;
  color: var(--ds-ink, #1a1a2e);
  text-decoration: none;
  transition: color 160ms cubic-bezier(0.2, 0, 0, 1);
}
.latest-title:hover {
  color: var(--ds-accent, #7c3aed);
}
.latest-title:focus-visible {
  outline: 2px solid var(--ds-accent, #7c3aed);
  outline-offset: 2px;
}
.latest-meta {
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  white-space: nowrap;
}
.latest-cat {
  font-size: 12px;
  color: var(--ds-accent, #7c3aed);
  text-decoration: none;
}
.latest-date {
  font-family: var(--ds-mono, monospace);
  font-size: 11px;
  color: var(--ds-muted, #6b7280);
  font-variant-numeric: tabular-nums;
}

.sec-sections {
  margin-bottom: 44px;
}
.sections-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
}
.section-cell {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 18px 20px;
  background: var(--ds-paper, #ffffff);
  border: 1px solid var(--ds-line, #e8e4df);
  border-radius: 10px;
}
.section-cell-link {
  font-weight: 700;
  font-size: 15px;
  color: var(--ds-ink, #1a1a2e);
  text-decoration: none;
}
.section-cell-link:hover {
  color: var(--ds-accent, #7c3aed);
}
.section-cell-link:focus-visible {
  outline: 2px solid var(--ds-accent, #7c3aed);
  outline-offset: 2px;
}
.section-cell-count {
  font-family: var(--ds-mono, monospace);
  font-size: 11px;
  color: var(--ds-muted, #6b7280);
  font-variant-numeric: tabular-nums;
}
.section-cell-latest {
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--ds-muted, #6b7280);
  text-decoration: none;
  transition: color 160ms cubic-bezier(0.2, 0, 0, 1);
}
.section-cell-latest:hover {
  color: var(--ds-ink, #1a1a2e);
}
.section-cell-latest:focus-visible {
  outline: 2px solid var(--ds-accent, #7c3aed);
  outline-offset: 2px;
}

@media (max-width: 860px) {
  .lead-article {
    grid-template-columns: 1fr;
    gap: 20px;
  }
  .latest-list {
    columns: 1;
  }
  .index-row {
    grid-template-columns: 32px minmax(0, 1fr) 24px;
  }
}
</style>
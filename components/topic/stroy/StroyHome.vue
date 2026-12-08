<script setup>
import { computed } from 'vue'
import { useNuxtApp, useAsyncData } from '#app'
import SapeBlock from '@/components/SapeBlock.vue'
import PopularArticles from '@/components/PopularArticles.vue'
import { formatArticleDate } from '@/composables/article-date'

const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)

const heroTitle = computed(() => {
  const s = site.value
  return s?.heroTitle || s?.title || 'Стройматериалы: каталог и подбор под задачу'
})

const heroText = computed(() => {
  const s = site.value
  return s?.heroText || s?.tagline || s?.description
    || 'Сравнение классов прочности, расхода и цен без маркетинга — только цифры, ГОСТы и расчёт на объект.'
})

const categories = computed(() => {
  const list = site.value?.categories
  return Array.isArray(list) ? list.filter((c) => c && (c.id || c.label)) : []
})

const groups = computed(() => {
  const list = site.value?.groups
  return Array.isArray(list) ? list.filter((g) => g && g.label) : []
})

const featured = computed(() => {
  const translations = site.value?.articleTranslations || {}
  const slugs = Array.isArray(site.value?.featuredArticles) && site.value.featuredArticles.length
    ? site.value.featuredArticles
    : Object.keys(translations)
  return slugs
    .map((slug) => {
      const t = translations[slug]
      if (!t || !t.title) return null
      return { slug, ...t }
    })
    .filter(Boolean)
    .slice(0, 10)
})

const { data: newsData } = useAsyncData(
  `stroy-news-${site.value?.domain || 'default'}`,
  async () => {
    const host = site.value?.domain || ''
    if (import.meta.server) {
      const { getPopular } = await import('../../../server/utils/popular')
      return getPopular(host, { type: 'news', limit: 4 })
    }
    return $fetch('/api/popular?type=news&limit=4', { query: { host } })
  },
  { server: true },
)
const newsItems = computed(() => newsData.value?.articles || [])

const faqItems = computed(() => {
  const faq = site.value?.homeFaq
  if (!Array.isArray(faq)) return []
  return faq
    .map((item) => ({ q: item?.q || item?.question || '', a: item?.a || item?.answer || '' }))
    .filter((item) => item.q || item.a)
    .slice(0, 4)
})

const steps = computed(() => (Array.isArray(site.value?.howSteps) ? site.value.howSteps.slice(0, 4) : []))
const checklist = computed(() => (Array.isArray(site.value?.checklist) ? site.value.checklist.slice(0, 6) : []))
const stepText = (s) => (typeof s === 'string' ? s : s?.title || s?.label || s?.text || '')
const checkText = (s) => (typeof s === 'string' ? s : s?.label || s?.text || '')
</script>

<template>
  <div class="stroy-home">
    <header class="hero">
      <div class="wrap hero-inner">
        <div class="hero-main">
          <p class="hero-kicker">
            <span class="kicker-code">ГОСТ / СНиП</span>
            <span v-if="site?.domain" class="kicker-domain">{{ site.domain }}</span>
          </p>
          <h1 class="hero-title">{{ heroTitle }}</h1>
          <p v-if="heroText" class="hero-text">{{ heroText }}</p>
          <div class="hero-actions">
            <a v-if="site?.heroButton?.href || site?.heroButton?.url" class="btn-primary"
               :href="site.heroButton.href || site.heroButton.url">
              {{ site.heroButton.label || 'Открыть каталог' }}</a>
            <a v-if="categories.length" class="btn-ghost" :href="`/category/${categories[0].id}`">
              {{ categories[0].label }}</a>
          </div>
        </div>
        <aside class="hero-stats" aria-label="Сводка каталога">
          <div class="stat">
            <span class="stat-num">{{ categories.length }}</span>
            <span class="stat-label">категорий материалов</span>
          </div>
          <div class="stat">
            <span class="stat-num">{{ featured.length }}</span>
            <span class="stat-label">разборов в подборке</span>
          </div>
          <p v-if="checklist.length" class="stat-note">Чек-лист приёмки на объекте: {{ checklist.length }} пунктов.</p>
        </aside>
      </div>
    </header>

    <section class="section wrap" aria-labelledby="cat-title">
      <div class="section-head">
        <h2 id="cat-title" class="section-title">Каталог по разделам</h2>
        <span class="section-meta">Сортировка: от объёма работ</span>
      </div>
      <nav v-if="categories.length" class="cat-grid" aria-label="Категории материалов">
        <a v-for="(cat, i) in categories" :key="cat.id" class="cat-cell" :href="`/category/${cat.id}`">
          <span class="cat-idx">{{ String(i + 1).padStart(2, '0') }}</span>
          <span class="cat-name">{{ cat.label }}</span>
          <span class="cat-arrow" aria-hidden="true">→</span>
        </a>
      </nav>
      <p v-else class="empty-line">Разделы каталога появятся после публикации первого материала.</p>
    </section>

    <section class="section section-alt" aria-labelledby="spec-title">
      <div class="wrap layout">
        <div class="layout-main">
          <div class="section-head">
            <h2 id="spec-title" class="section-title">Спецификация: разборы и обзоры</h2>
            <span class="section-meta">Обновляется по мере выхода статей</span>
          </div>

          <div v-if="featured.length" class="spec-table" role="table" aria-label="Подборка материалов">
            <div class="spec-row spec-head-row" role="row">
              <span class="spec-col">№</span>
              <span class="spec-col">Материал / тема</span>
              <span class="spec-col spec-hide-sm">Раздел</span>
              <span class="spec-col spec-hide-sm">Дата</span>
            </div>
            <NuxtLink v-for="(art, i) in featured" :key="art.slug" :to="`/article/${art.slug}`" class="spec-row" role="row">
              <span class="spec-col spec-col-idx">{{ String(i + 1).padStart(2, '0') }}</span>
              <span class="spec-col">
                <span class="spec-title-text">{{ art.title }}</span>
                <span v-if="art.excerpt" class="spec-excerpt">{{ art.excerpt }}</span>
              </span>
              <span class="spec-col spec-col-cat spec-hide-sm">{{ art.categoryLabel || art.topicLabel || '—' }}</span>
              <span class="spec-col spec-col-date spec-hide-sm">{{ formatArticleDate(art.datePublished || art.dateModified) }}</span>
            </NuxtLink>
          </div>
          <p v-else class="empty-line">Первые обзоры материалов появятся здесь в ближайших обновлениях.</p>

          <div v-if="groups.length" class="groups-row">
            <article v-for="g in groups" :key="g.id" class="group-item">
              <h3 class="group-label">{{ g.label }}</h3>
              <p v-if="g.description" class="group-desc">{{ g.description }}</p>
            </article>
          </div>
        </div>

        <aside class="layout-rail" aria-label="Дополнительно">
          <SapeBlock :site="site" position="stroy-home-rail" />

          <div v-if="steps.length" class="rail-block">
            <h3 class="rail-title">Порядок подбора</h3>
            <ol class="rail-steps">
              <li v-for="(step, i) in steps" :key="i" class="rail-step">
                <span class="step-num">{{ String(i + 1).padStart(2, '0') }}</span>
                <span>{{ stepText(step) }}</span>
              </li>
            </ol>
          </div>

          <div v-if="checklist.length" class="rail-block">
            <h3 class="rail-title">Чек-лист приёмки</h3>
            <ul class="rail-list">
              <li v-for="(item, i) in checklist" :key="i" class="rail-list-item">
                <span class="check-mark" aria-hidden="true">✓</span>
                <span>{{ checkText(item) }}</span>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </section>

    <section v-if="newsItems.length" class="section wrap" aria-labelledby="news-title">
      <div class="section-head">
        <h2 id="news-title" class="section-title">Свежие новости</h2>
        <a class="section-more" href="/news">Все новости →</a>
      </div>
      <ol class="news-list">
        <li v-for="(item, i) in newsItems" :key="item.slug" class="news-item">
          <a class="news-link" :href="`/article/${item.slug}`">
            <span class="news-idx">{{ String(i + 1).padStart(2, '0') }}</span>
            <span class="news-title">{{ item.title }}</span>
            <span class="news-cat">{{ item.categoryLabel || 'Новости' }}</span>
          </a>
        </li>
      </ol>
    </section>

    <section v-if="faqItems.length" class="section wrap" aria-labelledby="faq-title">
      <div class="section-head">
        <h2 id="faq-title" class="section-title">Частые вопросы по выбору материалов</h2>
      </div>
      <div class="faq-list">
        <details v-for="(item, i) in faqItems" :key="i" class="faq-item">
          <summary class="faq-q">{{ item.q }}</summary>
          <p v-if="item.a" class="faq-a">{{ item.a }}</p>
        </details>
      </div>
    </section>

    <PopularArticles :limit="4" title="Рекомендуем прочитать" sort="likes" />
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;600&family=IBM+Plex+Mono:wght@400;500&family=PT+Sans:wght@400;700&display=swap');

.stroy-home {
  --canvas: oklch(0.955 0.006 250);
  --surface: oklch(0.985 0.004 250);
  --elevated: oklch(0.995 0.003 90);
  --ink: oklch(0.22 0.012 250);
  --ink-soft: oklch(0.42 0.012 250);
  --line: oklch(0.84 0.008 250);
  --accent: oklch(0.62 0.19 45);
  --accent-ink: oklch(0.30 0.08 40);
  --font-head: 'Oswald', 'Arial Narrow', sans-serif;
  --font-body: 'PT Sans', 'Segoe UI', sans-serif;
  --font-mono: 'IBM Plex Mono', Consolas, monospace;
  --ease: cubic-bezier(0.2, 0, 0, 1);
  background: var(--canvas);
  color: var(--ink);
  font-family: var(--font-body);
  font-size: 16px;
  line-height: 1.55;
}

.wrap { max-width: 1120px; margin: 0 auto; padding-inline: 24px; }

/* Hero with blueprint grid */
.hero {
  background-color: var(--elevated);
  background-image:
    linear-gradient(to right, oklch(0.88 0.01 250 / 0.5) 1px, transparent 1px),
    linear-gradient(to bottom, oklch(0.88 0.01 250 / 0.5) 1px, transparent 1px),
    linear-gradient(to right, oklch(0.92 0.008 250 / 0.6) 1px, transparent 1px),
    linear-gradient(to bottom, oklch(0.92 0.008 250 / 0.6) 1px, transparent 1px);
  background-size: 96px 96px, 96px 96px, 24px 24px, 24px 24px;
  border-bottom: 1px solid var(--line);
}

.hero-inner { display: grid; grid-template-columns: minmax(0, 2fr) minmax(220px, 1fr); gap: 40px; padding-block: 56px; align-items: start; }

.hero-kicker { display: flex; gap: 16px; align-items: baseline; margin: 0 0 16px; font-family: var(--font-mono); font-size: 12px; letter-spacing: 0.08em; color: var(--ink-soft); }
.kicker-code { color: var(--accent); border: 1px solid var(--accent); padding: 2px 8px; font-variant-numeric: tabular-nums; }
.hero-title { font-family: var(--font-head); font-weight: 600; font-size: clamp(30px, 5vw, 52px); line-height: 1.05; letter-spacing: -0.02em; text-transform: uppercase; margin: 0 0 16px; text-wrap: balance; }
.hero-text { margin: 0 0 24px; max-width: 56ch; color: var(--ink-soft); font-size: clamp(15px, 1.6vw, 17px); }
.hero-actions { display: flex; flex-wrap: wrap; gap: 16px; }

.btn-primary, .btn-ghost {
  display: inline-flex; align-items: center; justify-content: center;
  min-height: 44px; min-width: 44px; padding: 0 24px;
  font-family: var(--font-head); font-weight: 500; font-size: 15px;
  letter-spacing: 0.03em; text-transform: uppercase; text-decoration: none;
  border: 1px solid transparent;
  transition: background-color 180ms var(--ease), border-color 180ms var(--ease), transform 180ms var(--ease);
}
.btn-primary { background: var(--accent); color: var(--surface); }
.btn-primary:hover { background-color: var(--accent-ink); transform: translateY(-1px); }
.btn-ghost { border-color: var(--ink); color: var(--ink); background: transparent; }
.btn-ghost:hover { border-color: var(--accent); color: var(--accent-ink); }

.hero-stats { border-left: 1px solid var(--line); padding-left: 24px; display: flex; flex-direction: column; gap: 16px; }
.stat-num { display: block; font-family: var(--font-mono); font-weight: 500; font-size: clamp(28px, 3.4vw, 40px); font-variant-numeric: tabular-nums; line-height: 1; }
.stat-label { display: block; margin-top: 4px; font-size: 13px; color: var(--ink-soft); }
.stat-note { margin: 8px 0 0; padding-top: 16px; border-top: 1px dashed var(--line); font-family: var(--font-mono); font-size: 12px; color: var(--ink-soft); }

.section { padding-block: 48px; }
.section-alt { background: var(--surface); border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
.section-head { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 24px; }
.section-title { font-family: var(--font-head); font-weight: 600; font-size: clamp(22px, 3vw, 30px); letter-spacing: -0.02em; text-transform: uppercase; margin: 0; }
.section-meta { font-family: var(--font-mono); font-size: 12px; color: var(--ink-soft); }

/* Category grid */
.cat-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); border-top: 1px solid var(--line); border-left: 1px solid var(--line); }
.cat-cell { display: flex; align-items: center; gap: 16px; min-height: 56px; padding: 12px 16px; border-right: 1px solid var(--line); border-bottom: 1px solid var(--line); text-decoration: none; color: var(--ink); transition: background-color 180ms var(--ease), border-color 180ms var(--ease); }
.cat-cell:hover { background-color: oklch(0.93 0.02 45); border-color: var(--accent); }
.cat-idx { font-family: var(--font-mono); font-size: 12px; font-variant-numeric: tabular-nums; color: var(--ink-soft); }
.cat-name { flex: 1; font-weight: 700; font-size: 15px; }
.cat-arrow { font-family: var(--font-mono); color: var(--accent); transition: transform 180ms var(--ease); }
.cat-cell:hover .cat-arrow { transform: translateX(4px); }

/* Layout: main + rail */
.layout { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 40px; align-items: start; }

.spec-table { border-top: 2px solid var(--ink); font-size: 14px; }
.spec-row {
  display: grid; grid-template-columns: 40px minmax(0, 1fr) 140px 96px; gap: 16px;
  align-items: baseline; padding: 12px 8px; border-bottom: 1px solid var(--line);
  text-decoration: none; color: var(--ink); transition: background-color 160ms var(--ease);
}
a.spec-row:hover { background-color: oklch(0.94 0.02 45); }
.spec-head-row { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.06em; text-transform: uppercase; color: var(--ink-soft); padding-top: 8px; }
.spec-col { min-width: 0; overflow-wrap: anywhere; }
.spec-col-idx, .spec-col-date { font-family: var(--font-mono); font-variant-numeric: tabular-nums; font-size: 12px; color: var(--ink-soft); }
.spec-col-cat { font-family: var(--font-mono); font-size: 12px; color: var(--ink-soft); }
.spec-title-text { display: block; font-weight: 700; font-size: 15px; }
.spec-excerpt {
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  margin-top: 4px; color: var(--ink-soft); font-size: 13px;
}

.groups-row { margin-top: 32px; display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 24px; }
.group-item { border-top: 1px solid var(--line); padding-top: 16px; }
.group-label { margin: 0 0 8px; font-family: var(--font-head); font-weight: 500; font-size: 17px; }
.group-desc { margin: 0; font-size: 14px; color: var(--ink-soft); }

/* Sidebar rail */
.layout-rail { display: flex; flex-direction: column; gap: 32px; border-left: 1px solid var(--line); padding-left: 32px; position: sticky; top: 24px; }
.rail-block { border-top: 2px solid var(--ink); padding-top: 12px; }
.rail-title { margin: 0 0 12px; font-family: var(--font-head); font-weight: 500; font-size: 15px; text-transform: uppercase; letter-spacing: 0.04em; }
.rail-steps { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
.rail-step { display: flex; gap: 12px; align-items: baseline; font-size: 14px; }
.step-num { font-family: var(--font-mono); font-size: 12px; font-variant-numeric: tabular-nums; color: var(--accent); }
.rail-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; font-size: 14px; }
.rail-list-item { display: flex; gap: 8px; }
.check-mark { font-family: var(--font-mono); color: var(--accent); }

/* FAQ */
.faq-list { border-top: 1px solid var(--line); }
.faq-item { border-bottom: 1px solid var(--line); }
.faq-q {
  list-style: none; cursor: pointer; display: flex; align-items: center; gap: 16px;
  min-height: 48px; padding: 12px 8px; font-weight: 700; font-size: 15px;
  transition: background-color 160ms var(--ease);
}
.faq-q::-webkit-details-marker { display: none; }
.faq-q::before { content: '+'; font-family: var(--font-mono); color: var(--accent); }
details[open] .faq-q::before { content: '−'; }
.faq-q:hover { background-color: oklch(0.94 0.01 250); }
.faq-a { margin: 0; padding: 0 8px 16px 40px; color: var(--ink-soft); max-width: 72ch; }

/* News list */
.section-more { font-family: var(--font-mono); font-size: 12px; color: var(--accent); text-decoration: none; letter-spacing: 0.04em; }
.section-more:hover { text-decoration: underline; }
.news-list { list-style: none; margin: 0; padding: 0; border-top: 2px solid var(--ink); }
.news-item { border-bottom: 1px solid var(--line); }
.news-link {
  display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; gap: 16px; align-items: baseline;
  padding: 14px 8px; text-decoration: none; color: var(--ink);
  transition: background-color 160ms var(--ease);
}
.news-link:hover { background-color: oklch(0.94 0.02 45); }
.news-idx { font-family: var(--font-mono); font-size: 12px; font-variant-numeric: tabular-nums; color: var(--accent); }
.news-title { font-weight: 700; font-size: 15px; overflow-wrap: anywhere; }
.news-cat { font-family: var(--font-mono); font-size: 12px; color: var(--ink-soft); }

.empty-line { margin: 0; padding: 24px 0; border-top: 1px dashed var(--line); font-family: var(--font-mono); font-size: 13px; color: var(--ink-soft); }

a:focus-visible, summary:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

@media (max-width: 900px) {
  .layout { grid-template-columns: 1fr; }
  .layout-rail { border-left: none; padding: 24px 0 0; border-top: 1px solid var(--line); position: static; }
}

@media (max-width: 720px) {
  .hero-inner { grid-template-columns: 1fr; gap: 32px; padding: 40px 0; }
  .hero-stats { border-left: none; border-top: 1px solid var(--line); padding: 24px 0 0; flex-direction: row; flex-wrap: wrap; gap: 24px; }
  .stat-note { flex-basis: 100%; }
  .spec-row { grid-template-columns: 32px minmax(0, 1fr); }
  .spec-hide-sm { display: none; }
}

@media (max-width: 400px) {
  .wrap { padding: 0 16px; }
  .cat-grid { grid-template-columns: 1fr; }
}
</style>
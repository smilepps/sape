<script setup>
// one file one site: stroyio.ru (topic=stroy); unique category design; no cross-site reuse
import { computed } from 'vue'
import { useRoute, useNuxtApp, useHead } from '#app'
import PopularArticles from '@/components/PopularArticles.vue'
import { formatArticleDate } from '@/composables/article-date'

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
      date: formatArticleDate(articleDate(article)),
      sortKey: articleDate(article) || String(articleSlug),
    }))
    .sort((a, b) => (a.sortKey < b.sortKey ? 1 : -1)),
)

const lead = computed(() => articles.value[0] || null)
const rest = computed(() => articles.value.slice(1))
const lastUpdated = computed(() => articles.value[0]?.date || '')

// Тематическая перелинковка: слои кровельного пирога, каждый слой ведёт на разбор
// раздела, подобранный по тегам статьи. Блок только для раздела «Кровля».
const isRoofing = computed(() => String(category.value.id || '').toLowerCase() === 'krovlya')

const roofLayers = computed(() => {
  if (!isRoofing.value) return []
  const defs = [
    { name: 'Кровельное покрытие', note: 'Металлопрокат, гибкая и плоская кровля: выбор материала и покрытие.', tags: ['металлочерепица', 'гибкая черепица', 'профнастил', 'плоская кровля'] },
    { name: 'Обрешётка и контробрешётка', note: 'Порядок слоёв, вентзазор и крепёж обрешётки.', tags: ['обрешётка', 'контробрешётка', 'вентзазор'] },
    { name: 'Гидро-ветрозащита', note: 'Защита утеплителя от влаги и выветривания.', tags: ['гидроизоляция', 'вентзазор', 'пароизоляция'] },
    { name: 'Утеплитель и чердак', note: 'Холодный и тёплый чердак, пароизоляция, конденсат.', tags: ['утепление', 'чердак', 'пароизоляция', 'конденсат'] },
    { name: 'Водосточная система', note: 'Жёлоба, трубы и обслуживание стока с кровли.', tags: ['водосток', 'жёлоба', 'трубы'] },
    { name: 'Снегозадержатели', note: 'Опоры и задержатели снега на скатной кровле.', tags: ['снегозадержатели', 'снеговая нагрузка'] },
    { name: 'Монтаж и приёмка', note: 'Ошибки монтажа, которые стоят денег на объекте.', tags: ['монтаж', 'ошибки монтажа', 'приёмка работ'] },
  ]
  const pool = Object.entries(translations.value)
    .filter(([, article]) => matchesCategory(article))
    .map(([articleSlug, article]) => ({
      slug: articleSlug,
      title: article.title || articleSlug,
      tagSet: new Set((Array.isArray(article.tags) ? article.tags : []).map((t) => String(t).toLowerCase())),
    }))
  // Пары «слой-статья» по убыванию совпадения тегов; жадное назначение без повторов,
  // затем возврат к исходному порядку слоёв.
  const pairs = []
  defs.forEach((def, layerIdx) => {
    pool.forEach((art) => {
      const score = def.tags.reduce((acc, t) => acc + (art.tagSet.has(t.toLowerCase()) ? 1 : 0), 0)
      if (score > 0) pairs.push({ layerIdx, art, score })
    })
  })
  pairs.sort((a, b) => b.score - a.score || a.layerIdx - b.layerIdx)
  const usedArt = new Set()
  const usedLayer = new Set()
  const result = new Map()
  for (const pair of pairs) {
    if (usedArt.has(pair.art.slug) || usedLayer.has(pair.layerIdx)) continue
    usedArt.add(pair.art.slug)
    usedLayer.add(pair.layerIdx)
    result.set(pair.layerIdx, pair.art)
  }
  return defs
    .map((def, i) => {
      const art = result.get(i)
      return art ? { ...def, slug: art.slug, title: art.title } : null
    })
    .filter(Boolean)
})

// FAQ раздела: вопросы из статей с ссылками на первоисточник.
const sectionFaq = computed(() => {
  const items = []
  for (const [articleSlug, article] of Object.entries(translations.value)) {
    if (!matchesCategory(article)) continue
    for (const item of Array.isArray(article.faq) ? article.faq : []) {
      const q = String(item?.question || '').trim()
      const a = String(item?.answer || '').trim()
      if (!q || !a) continue
      items.push({ q, a, slug: articleSlug, title: article.title || articleSlug })
      if (items.length >= 8) return items
    }
  }
  return items
})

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
    .slice(0, 16)
    .map(([tag, count]) => ({ tag, count }))
})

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

const latestAcrossSite = computed(() =>
  Object.entries(translations.value)
    .filter(([, article]) => article?.hidden !== true)
    .map(([articleSlug, article]) => ({
      slug: articleSlug,
      title: article.title || articleSlug,
      categoryLabel: article.categoryLabel || article.category || '',
      date: formatArticleDate(articleDate(article)),
      sortKey: articleDate(article) || String(articleSlug),
    }))
    .sort((a, b) => (a.sortKey < b.sortKey ? 1 : -1))
    .slice(0, 8),
)

function pad(n) {
  return String(n).padStart(2, '0')
}

// Фолбэк на плейсхолдер, если обложка статьи отсутствует на сервере.
function onImageError(event) {
  const img = event?.currentTarget
  if (!img) return
  const fallback = '/assets/hero.svg'
  try {
    if (new URL(img.src).pathname !== fallback) img.src = fallback
  } catch { img.src = fallback }
}

function plural(n, one, few, many) {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}

useHead(() => ({
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'СтройБаза', item: `${site.value?.canonicalUrl || ''}/` },
          { '@type': 'ListItem', position: 2, name: category.value.label || slug.value, item: `${site.value?.canonicalUrl || ''}/category/${encodeURIComponent(slug.value)}` },
        ],
      }),
    },
  ],
}))
</script>

<template>
  <div class="stroy-cat">
    <div class="wrap">
      <nav class="crumbs" aria-label="Хлебные крошки">
        <a class="crumb-link" href="/">СтройБаза</a>
        <span class="crumb-sep" aria-hidden="true">/</span>
        <a class="crumb-link" href="/catalog">Каталог</a>
        <span class="crumb-sep" aria-hidden="true">/</span>
        <span class="crumb-current" aria-current="page">{{ category.label }}</span>
      </nav>

      <header class="cat-head">
        <div class="cat-head-main">
          <p class="cat-kicker">
            <span class="kicker-code">РАЗДЕЛ / {{ pad(articles.length) }}</span>
            <span v-if="lastUpdated">обновлено {{ lastUpdated }}</span>
          </p>
          <h1 class="cat-title">{{ category.label }}</h1>
          <p v-if="category.description" class="cat-description">{{ category.description }}</p>
          <p class="cat-meta">
            <strong>{{ articles.length }}</strong>
            {{ plural(articles.length, 'материал', 'материала', 'материалов') }}
            в разделе<span v-if="roofLayers.length"> · {{ roofLayers.length }} тем в навигации</span>
          </p>
        </div>
        <a class="cat-catalog-link" href="/catalog">Весь каталог журнала →</a>
      </header>
    </div>

    <section v-if="roofLayers.length" class="roof-pie" aria-labelledby="roof-pie-title">
      <div class="wrap">
        <div class="section-head">
          <h2 id="roof-pie-title" class="section-title">Навигация по разделу: слои кровли</h2>
          <span class="section-meta">От покрытия до стока воды</span>
        </div>
        <ol class="pie-list">
          <li v-for="(layer, i) in roofLayers" :key="layer.name" class="pie-row">
            <span class="pie-idx" aria-hidden="true">{{ pad(i + 1) }}</span>
            <div class="pie-body">
              <span class="pie-name">{{ layer.name }}</span>
              <span class="pie-note">{{ layer.note }}</span>
            </div>
            <a class="pie-link" :href="`/article/${layer.slug}`">{{ layer.title }} →</a>
          </li>
        </ol>
      </div>
    </section>

    <div class="wrap cat-body">
      <section v-if="lead" class="lead-article" aria-labelledby="lead-title">
        <a class="lead-image-link" :href="`/article/${lead.slug}`">
          <img class="lead-image" :src="lead.image" :alt="lead.title" loading="lazy" @error="onImageError" />
        </a>
        <div class="lead-body">
          <span class="lead-kicker">Свежий материал раздела</span>
          <h2 id="lead-title" class="lead-title"><a :href="`/article/${lead.slug}`">{{ lead.title }}</a></h2>
          <p v-if="lead.excerpt" class="lead-excerpt">{{ lead.excerpt }}</p>
          <a class="lead-read" :href="`/article/${lead.slug}`">Читать статью →</a>
        </div>
      </section>

      <section v-if="rest.length" class="sec-index" aria-labelledby="index-title">
        <div class="section-head">
          <h2 id="index-title" class="section-title">Все материалы раздела</h2>
          <span class="section-meta">Сортировка: по дате обновления</span>
        </div>
        <ol class="index-list">
          <li v-for="(article, i) in rest" :key="article.slug" class="index-row">
            <span class="index-num" aria-hidden="true">{{ pad(i + 2) }}</span>
            <div class="index-body">
              <a class="index-title" :href="`/article/${article.slug}`">{{ article.title }}</a>
              <p v-if="article.excerpt" class="index-excerpt">{{ article.excerpt }}</p>
              <span v-if="article.date" class="index-date">{{ article.date }}</span>
            </div>
            <a class="index-go" :href="`/article/${article.slug}`" :aria-label="`Открыть: ${article.title}`" aria-hidden="true" tabindex="-1">→</a>
          </li>
        </ol>
      </section>

      <p v-if="!articles.length" class="sec-empty">
        В разделе пока нет материалов. Посмотрите
        <a href="/catalog">каталог журнала</a> или выберите другой раздел ниже.
      </p>

      <section v-if="sectionFaq.length" class="sec-faq" aria-labelledby="faq-title">
        <div class="section-head">
          <h2 id="faq-title" class="section-title">Вопросы раздела</h2>
          <span class="section-meta">Ответы из обзоров материалов</span>
        </div>
        <div class="faq-list">
          <details v-for="(item, i) in sectionFaq" :key="`${item.slug}-${i}`" class="faq-item">
            <summary class="faq-q">{{ item.q }}</summary>
            <p class="faq-a">
              {{ item.a }}
              <a class="faq-src" :href="`/article/${item.slug}`">Источник: {{ item.title }} →</a>
            </p>
          </details>
        </div>
      </section>

      <section v-if="sectionTags.length" class="sec-tags" aria-labelledby="tags-title">
        <h2 id="tags-title" class="section-title">Темы раздела</h2>
        <div class="tags-row">
          <a
            v-for="t in sectionTags"
            :key="t.tag"
            class="tag-link"
            :href="`/tag/${encodeURIComponent(t.tag)}`"
          >{{ t.tag }}<span class="tag-n">{{ t.count }}</span></a>
        </div>
      </section>

      <section v-if="otherSections.length" class="sec-sections" aria-labelledby="sections-title">
        <div class="section-head">
          <h2 id="sections-title" class="section-title">Смежные разделы журнала</h2>
          <span class="section-meta">Последний материал каждого раздела</span>
        </div>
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

      <section v-if="latestAcrossSite.length" class="sec-latest" aria-labelledby="latest-title">
        <div class="section-head">
          <h2 id="latest-title" class="section-title">Свежие публикации журнала</h2>
          <a class="section-more" href="/news">Все новости →</a>
        </div>
        <ul class="latest-list">
          <li v-for="article in latestAcrossSite" :key="article.slug" class="latest-row">
            <a class="latest-title" :href="`/article/${article.slug}`">{{ article.title }}</a>
            <span class="latest-meta">
              <a
                v-if="article.categoryLabel"
                class="latest-cat"
                :href="`/category/${encodeURIComponent(article.categoryLabel)}`"
              >{{ article.categoryLabel }}</a>
              <span v-if="article.date" class="latest-date">{{ article.date }}</span>
            </span>
          </li>
        </ul>
      </section>
    </div>

    <PopularArticles :limit="3" title="Читайте также" sort="likes" />
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;600&family=IBM+Plex+Mono:wght@400;500&family=PT+Sans:wght@400;700&display=swap');

.stroy-cat {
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
  padding-bottom: 56px;
}

.wrap { max-width: 1120px; margin: 0 auto; padding-inline: 24px; }

/* Breadcrumbs */
.crumbs {
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
  padding: 20px 0 4px;
  font-family: var(--font-mono); font-size: 12px; color: var(--ink-soft);
}
.crumb-link { color: var(--ink-soft); text-decoration: none; border-bottom: 1px solid transparent; transition: color 160ms var(--ease), border-color 160ms var(--ease); }
.crumb-link:hover { color: var(--accent); border-bottom-color: var(--accent); }
.crumb-sep { color: var(--line); }
.crumb-current { color: var(--ink); }

/* Head */
.cat-head {
  display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; flex-wrap: wrap;
  padding: 16px 0 28px;
  border-bottom: 2px solid var(--ink);
}
.cat-kicker { display: flex; gap: 16px; align-items: baseline; margin: 0 0 14px; font-family: var(--font-mono); font-size: 12px; letter-spacing: 0.08em; color: var(--ink-soft); }
.kicker-code { color: var(--accent); border: 1px solid var(--accent); padding: 2px 8px; font-variant-numeric: tabular-nums; }
.cat-title {
  font-family: var(--font-head); font-weight: 600; text-transform: uppercase;
  font-size: clamp(30px, 5vw, 48px); line-height: 1.05; letter-spacing: -0.02em;
  margin: 0 0 10px; text-wrap: balance;
}
.cat-description { margin: 0 0 10px; max-width: 62ch; color: var(--ink-soft); }
.cat-meta { margin: 0; font-family: var(--font-mono); font-size: 12px; color: var(--ink-soft); font-variant-numeric: tabular-nums; }
.cat-meta strong { color: var(--ink); }
.cat-catalog-link {
  font-family: var(--font-head); font-weight: 500; font-size: 14px; letter-spacing: 0.03em; text-transform: uppercase;
  color: var(--accent); text-decoration: none; white-space: nowrap;
  border: 1px solid var(--accent); padding: 10px 18px;
  transition: background-color 180ms var(--ease), color 180ms var(--ease);
}
.cat-catalog-link:hover { background: var(--accent); color: var(--elevated); }

/* Roof-pie navigation */
.roof-pie {
  background-color: var(--elevated);
  background-image:
    linear-gradient(to right, oklch(0.88 0.01 250 / 0.5) 1px, transparent 1px),
    linear-gradient(to bottom, oklch(0.88 0.01 250 / 0.5) 1px, transparent 1px);
  background-size: 96px 96px;
  border-bottom: 1px solid var(--line);
  padding-block: 40px;
  margin-top: 8px;
}
.section-head { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 20px; }
.section-title { font-family: var(--font-head); font-weight: 600; font-size: clamp(20px, 2.6vw, 26px); letter-spacing: -0.02em; text-transform: uppercase; margin: 0; }
.section-meta { font-family: var(--font-mono); font-size: 12px; color: var(--ink-soft); }
.section-more { font-family: var(--font-mono); font-size: 12px; color: var(--accent); text-decoration: none; letter-spacing: 0.04em; }
.section-more:hover { text-decoration: underline; }

.pie-list { list-style: none; margin: 0; padding: 0; border-top: 2px solid var(--ink); }
.pie-row {
  display: grid; grid-template-columns: 40px minmax(0, 1fr) minmax(0, 0.9fr); gap: 16px;
  align-items: baseline; padding: 14px 8px; border-bottom: 1px solid var(--line);
  transition: background-color 160ms var(--ease);
}
.pie-row:hover { background: oklch(0.94 0.02 45); }
.pie-idx { font-family: var(--font-mono); font-size: 12px; font-variant-numeric: tabular-nums; color: var(--accent); }
.pie-name { display: block; font-weight: 700; font-size: 15px; }
.pie-note { display: block; margin-top: 2px; font-size: 13px; color: var(--ink-soft); }
.pie-link { font-size: 14px; color: var(--accent-ink); text-decoration: none; overflow-wrap: anywhere; transition: color 160ms var(--ease); }
.pie-link:hover { color: var(--accent); text-decoration: underline; }

/* Body */
.cat-body { padding-top: 40px; }
.cat-body section { margin-bottom: 48px; }

/* Lead */
.lead-article {
  display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 34px;
  align-items: center; margin-bottom: 52px;
}
.lead-image-link { display: block; border: 1px solid var(--line); background: var(--elevated); }
.lead-image { display: block; width: 100%; height: auto; }
.lead-kicker {
  display: inline-block; font-family: var(--font-mono); font-size: 12px;
  letter-spacing: 0.08em; text-transform: uppercase; color: var(--accent); margin-bottom: 12px;
}
.lead-title { font-family: var(--font-head); font-weight: 500; font-size: clamp(22px, 2.6vw, 30px); line-height: 1.15; letter-spacing: -0.01em; margin: 0 0 14px; }
.lead-title a { color: var(--ink); text-decoration: none; transition: color 160ms var(--ease); }
.lead-title a:hover { color: var(--accent); }
.lead-excerpt { margin: 0 0 18px; color: var(--ink-soft); line-height: 1.7; }
.lead-read { font-weight: 700; font-size: 15px; color: var(--accent); text-decoration: none; }
.lead-read:hover { text-decoration: underline; }

/* Index */
.index-list { list-style: none; margin: 0; padding: 0; border-top: 2px solid var(--ink); }
.index-row {
  display: grid; grid-template-columns: 44px minmax(0, 1fr) 32px; gap: 14px;
  align-items: baseline; padding: 18px 8px; border-bottom: 1px solid var(--line);
  transition: background-color 160ms var(--ease);
}
.index-row:hover { background: oklch(0.94 0.02 45); }
.index-num { font-family: var(--font-mono); font-size: 13px; color: var(--accent); font-variant-numeric: tabular-nums; }
.index-title { display: inline-block; font-size: 17px; font-weight: 700; line-height: 1.35; color: var(--ink); text-decoration: none; transition: color 160ms var(--ease); }
.index-title:hover { color: var(--accent); }
.index-excerpt { margin: 6px 0 0; font-size: 14px; line-height: 1.6; color: var(--ink-soft); max-width: 68ch; }
.index-date { display: inline-block; margin-top: 6px; font-family: var(--font-mono); font-size: 12px; color: var(--ink-soft); font-variant-numeric: tabular-nums; }
.index-go { color: var(--accent); text-decoration: none; font-size: 18px; justify-self: end; }

.sec-empty { padding: 24px 0; border-top: 1px dashed var(--line); color: var(--ink-soft); font-family: var(--font-mono); font-size: 13px; }
.sec-empty a { color: var(--accent); }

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
.faq-q:hover { background: oklch(0.94 0.01 250); }
.faq-a { margin: 0; padding: 0 8px 16px 40px; color: var(--ink-soft); max-width: 76ch; }
.faq-src { display: inline-block; margin-top: 6px; font-family: var(--font-mono); font-size: 12px; color: var(--accent); text-decoration: none; }
.faq-src:hover { text-decoration: underline; }

/* Tags */
.tags-row { display: flex; flex-wrap: wrap; gap: 8px; }
.tag-link {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 7px 14px; border: 1px solid var(--line);
  font-family: var(--font-mono); font-size: 13px; color: var(--ink); text-decoration: none;
  transition: border-color 160ms var(--ease), color 160ms var(--ease), background-color 160ms var(--ease);
}
.tag-link:hover { border-color: var(--accent); color: var(--accent-ink); background: oklch(0.94 0.02 45); }
.tag-n { font-size: 11px; color: var(--ink-soft); font-variant-numeric: tabular-nums; }

/* Other sections */
.sections-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1px; background: var(--line); border: 1px solid var(--line); }
.section-cell { display: flex; flex-direction: column; gap: 8px; padding: 18px 20px; background: var(--surface); }
.section-cell-link { display: flex; align-items: baseline; gap: 8px; font-family: var(--font-head); font-weight: 500; font-size: 16px; text-transform: uppercase; letter-spacing: 0.02em; color: var(--ink); text-decoration: none; transition: color 160ms var(--ease); }
.section-cell-link:hover { color: var(--accent); }
.section-cell-count { font-family: var(--font-mono); font-size: 11px; color: var(--ink-soft); font-variant-numeric: tabular-nums; }
.section-cell-latest { font-size: 13.5px; line-height: 1.5; color: var(--ink-soft); text-decoration: none; transition: color 160ms var(--ease); }
.section-cell-latest:hover { color: var(--ink); }

/* Latest across site */
.latest-list { list-style: none; margin: 0; padding: 0; border-top: 2px solid var(--ink); }
.latest-row {
  display: flex; align-items: baseline; justify-content: space-between; gap: 14px;
  padding: 11px 8px; border-bottom: 1px solid var(--line);
  transition: background-color 160ms var(--ease);
}
.latest-row:hover { background: oklch(0.94 0.02 45); }
.latest-title { font-size: 15px; line-height: 1.4; color: var(--ink); text-decoration: none; transition: color 160ms var(--ease); overflow-wrap: anywhere; }
.latest-title:hover { color: var(--accent); }
.latest-meta { display: inline-flex; align-items: baseline; gap: 10px; white-space: nowrap; }
.latest-cat { font-family: var(--font-mono); font-size: 12px; color: var(--accent); text-decoration: none; }
.latest-cat:hover { text-decoration: underline; }
.latest-date { font-family: var(--font-mono); font-size: 11px; color: var(--ink-soft); font-variant-numeric: tabular-nums; }

a:focus-visible, summary:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

@media (max-width: 900px) {
  .lead-article { grid-template-columns: 1fr; gap: 20px; }
  .pie-row { grid-template-columns: 32px minmax(0, 1fr); }
  .pie-link { grid-column: 2; }
}

@media (max-width: 720px) {
  .index-row { grid-template-columns: 32px minmax(0, 1fr); }
  .index-go { display: none; }
  .cat-catalog-link { width: 100%; text-align: center; }
}

@media (max-width: 400px) {
  .wrap { padding: 0 16px; }
}
</style>
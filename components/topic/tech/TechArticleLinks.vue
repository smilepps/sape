<script setup>
// one file one site: web-smile.ru (topic=tech); article internal-linking blocks; no cross-site reuse
import { computed } from 'vue'
import { useNuxtApp } from '#app'

const props = defineProps({
  article: { type: Object, required: true },
  slug: { type: String, required: true },
})

const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)
const translations = computed(() => site.value?.articleTranslations || {})

function fmtDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(d)
}

function articleDate(article) {
  return article?.dateModified || article?.datePublished || ''
}

function tagList(article) {
  return (Array.isArray(article?.tags) ? article.tags : [])
    .map((tag) => String(tag || '').trim())
    .filter(Boolean)
}

function tagKey(tag) {
  return String(tag || '').trim().toLowerCase()
}

// Все материалы сайта без скрытых и без текущей статьи.
const pool = computed(() =>
  Object.entries(translations.value)
    .filter(([articleSlug, article]) => articleSlug !== props.slug && article?.hidden !== true)
    .map(([articleSlug, article]) => ({
      slug: articleSlug,
      title: article.title || articleSlug,
      excerpt: article.excerpt || '',
      category: String(article.category || ''),
      categoryLabel: article.categoryLabel || article.category || '',
      tags: tagList(article),
      date: fmtDate(articleDate(article)),
      sortKey: articleDate(article) || String(articleSlug),
    })),
)

// Теги статьи лежат в карте articleTranslations сайта; берём их, если в статье их нет.
const effectiveTags = computed(() => {
  const merged = tagList(props.article)
  if (merged.length) return merged
  const stored = tagList(translations.value?.[props.slug]?.tags)
  return stored.length ? stored : merged
})

const currentTagKeys = computed(() => new Set(effectiveTags.value.map(tagKey)))

if (import.meta.server) {
  console.log('TAL-DEBUG setup', JSON.stringify({
    slug: props.slug,
    hasSite: !!site.value,
    nTranslations: Object.keys(translations.value || {}).length,
    storedTags: translations.value?.[props.slug]?.tags || null,
  }))
}

const sameCategory = computed(() => {
  const wanted = String(props.article?.category || '').toLowerCase()
  const wantedLabel = String(props.article?.categoryLabel || '').toLowerCase()
  if (!wanted && !wantedLabel) return false
  return (item) =>
    String(item.category || '').toLowerCase() === wanted
    || String(item.categoryLabel || '').toLowerCase() === wantedLabel
})

// Теги статьи с количеством материалов на которые они стоят.
const articleTags = computed(() => {
  const counter = new Map()
  for (const item of pool.value) {
    for (const tag of item.tags) {
      counter.set(tagKey(tag), { tag, count: (counter.get(tagKey(tag))?.count || 0) + 1 })
    }
  }
  return effectiveTags.value
    .map((tag) => ({ tag, count: counter.get(tagKey(tag))?.count || 1 }))
})

// Если у статьи нет своих тегов — показываем теги раздела, чтобы блок не пустовал.
const tagBlock = computed(() => {
  if (articleTags.value.length) {
    return { title: 'Теги статьи', items: articleTags.value, alt: false }
  }
  const inCategory = sameCategory.value
  if (typeof inCategory !== 'function') return null
  const counter = new Map()
  for (const item of pool.value) {
    if (!inCategory(item)) continue
    for (const tag of item.tags) {
      const key = tagKey(tag)
      counter.set(key, { tag, count: (counter.get(key)?.count || 0) + 1 })
    }
  }
  const items = [...counter.values()]
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'ru'))
    .slice(0, 8)
  return items.length ? { title: 'Темы раздела', items, alt: true } : null
})

// Similar: сначала общие теги, затем совпадение раздела, затем свежесть.
const similar = computed(() => {
  const inCategory = sameCategory.value
  return pool.value
    .map((item) => {
      const shared = item.tags.filter((tag) => currentTagKeys.value.has(tagKey(tag)))
      return { ...item, sharedCount: shared.length, sameCat: typeof inCategory === 'function' && inCategory(item) }
    })
    .sort((a, b) =>
      b.sharedCount - a.sharedCount
      || Number(b.sameCat) - Number(a.sameCat)
      || (a.sortKey < b.sortKey ? 1 : -1))
    .slice(0, 6)
    .filter((item) => item.sharedCount > 0 || item.sameCat)
})

// Смежные темы: теги похожих материалов, которых нет у текущей статьи.
const relatedTags = computed(() => {
  const counter = new Map()
  for (const item of similar.value) {
    for (const tag of item.tags) {
      const key = tagKey(tag)
      if (currentTagKeys.value.has(key)) continue
      counter.set(key, { tag, count: (counter.get(key)?.count || 0) + 1 })
    }
  }
  return [...counter.values()]
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'ru'))
    .slice(0, 10)
})

const similarSlugs = computed(() => new Set(similar.value.map((item) => item.slug)))

// Детерминированная «случайная» подборка: сид — slug статьи, одинаков на сервере и клиенте.
function seedFrom(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry32(seed) {
  let a = seed
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const randomPicks = computed(() => {
  const candidates = pool.value.filter((item) => !similarSlugs.value.has(item.slug))
  if (!candidates.length) return []
  const rand = mulberry32(seedFrom(props.slug))
  const shuffled = [...candidates]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    const tmp = shuffled[i]
    shuffled[i] = shuffled[j]
    shuffled[j] = tmp
  }
  return shuffled.slice(0, 5)
})

// Свежие материалы текущего раздела (без текущей статьи).
const latestInCategory = computed(() => {
  const inCategory = sameCategory.value
  if (typeof inCategory !== 'function') return []
  return pool.value
    .filter(inCategory)
    .sort((a, b) => (a.sortKey < b.sortKey ? 1 : -1))
    .slice(0, 4)
})

const categoryHref = computed(() => {
  const label = props.article?.categoryLabel || props.article?.category || ''
  return label ? `/category/${encodeURIComponent(label)}` : '/catalog'
})
</script>

<template>
  <div class="tech-article-links">
    <section v-if="tagBlock" class="al-block al-tags">
      <h2 class="al-title">{{ tagBlock.title }}</h2>
      <div class="al-chips">
        <a
          v-for="t in tagBlock.items"
          :key="t.tag"
          class="al-chip"
          :class="{ 'al-chip-alt': tagBlock.alt }"
          :href="`/tag/${encodeURIComponent(t.tag)}`"
        >{{ t.tag }}<span class="al-chip-n">{{ t.count }}</span></a>
      </div>
    </section>

    <section v-if="relatedTags.length && articleTags.length" class="al-block al-related-tags">
      <h2 class="al-title">Смежные темы</h2>
      <div class="al-chips">
        <a
          v-for="t in relatedTags"
          :key="t.tag"
          class="al-chip al-chip-alt"
          :href="`/tag/${encodeURIComponent(t.tag)}`"
        >{{ t.tag }}<span class="al-chip-n">{{ t.count }}</span></a>
      </div>
    </section>

    <section v-if="similar.length" class="al-block al-similar">
      <h2 class="al-title">Похожие статьи</h2>
      <ol class="al-similar-list">
        <li v-for="(item, i) in similar" :key="item.slug" class="al-similar-row">
          <span class="al-num" aria-hidden="true">{{ String(i + 1).padStart(2, '0') }}</span>
          <div class="al-row-body">
            <a class="al-row-title" :href="`/article/${item.slug}`">{{ item.title }}</a>
            <p class="al-row-meta">
              <a class="al-row-cat" :href="categoryHref">{{ item.categoryLabel }}</a>
              <span v-if="item.date"> · {{ item.date }}</span>
              <span v-if="item.sharedCount" class="al-row-shared"> · общие темы: {{ item.sharedCount }}</span>
            </p>
          </div>
          <a class="al-row-go" :href="`/article/${item.slug}`" :aria-label="`Открыть: ${item.title}`">→</a>
        </li>
      </ol>
    </section>

    <section v-if="randomPicks.length" class="al-block al-random">
      <h2 class="al-title">Читайте также в журнале</h2>
      <ul class="al-random-list">
        <li v-for="item in randomPicks" :key="item.slug" class="al-random-row">
          <a class="al-random-title" :href="`/article/${item.slug}`">{{ item.title }}</a>
          <span class="al-random-meta">
            <a v-if="item.categoryLabel" class="al-random-cat" :href="categoryHref">{{ item.categoryLabel }}</a>
            <span v-if="item.date">{{ item.date }}</span>
          </span>
        </li>
      </ul>
    </section>

    <section v-if="latestInCategory.length" class="al-block al-latest">
      <h2 class="al-title">
        Свежее в разделе
        <a class="al-latest-all" :href="categoryHref">все материалы →</a>
      </h2>
      <ul class="al-random-list">
        <li v-for="item in latestInCategory" :key="item.slug" class="al-random-row">
          <a class="al-random-title" :href="`/article/${item.slug}`">{{ item.title }}</a>
          <span class="al-random-meta">
            <span v-if="item.date">{{ item.date }}</span>
          </span>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.tech-article-links {
  margin: 8px 0 0;
  border-top: 2px solid var(--ds-ink, #1a1a2e);
  padding-top: 26px;
  display: flex;
  flex-direction: column;
  gap: 34px;
}

.al-title {
  font-family: var(--ds-display, Georgia, serif);
  font-size: 21px;
  letter-spacing: -0.015em;
  color: var(--ds-ink, #1a1a2e);
  margin: 0 0 14px;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.al-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.al-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 12px;
  min-height: 36px;
  border: 1px solid var(--ds-line, #e8e4df);
  border-radius: 999px;
  background: var(--ds-paper, #fff);
  color: var(--ds-ink, #1a1a2e);
  font-size: 13.5px;
  text-decoration: none;
  transition: border-color 160ms cubic-bezier(0.2, 0, 0, 1), background-color 160ms cubic-bezier(0.2, 0, 0, 1);
}
.al-chip:hover {
  border-color: var(--ds-accent, #7c3aed);
}
.al-chip:focus-visible {
  outline: 2px solid var(--ds-accent, #7c3aed);
  outline-offset: 2px;
}
.al-chip-alt {
  background: transparent;
  border-style: dashed;
}
.al-chip-n {
  font-family: var(--ds-mono, monospace);
  font-size: 11px;
  color: var(--ds-muted, #6b7280);
  font-variant-numeric: tabular-nums;
}

.al-similar-list {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 1px solid var(--ds-line, #e8e4df);
}
.al-similar-row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 4px;
  border-bottom: 1px solid var(--ds-line, #e8e4df);
}
.al-num {
  font-family: var(--ds-mono, monospace);
  font-size: 12px;
  color: var(--ds-muted, #6b7280);
  font-variant-numeric: tabular-nums;
  min-width: 22px;
}
.al-row-body {
  flex: 1;
  min-width: 0;
}
.al-row-title {
  color: var(--ds-ink, #1a1a2e);
  font-weight: 600;
  font-size: 15.5px;
  line-height: 1.4;
  text-decoration: none;
  border-bottom: 1px solid transparent;
  transition: border-color 160ms cubic-bezier(0.2, 0, 0, 1);
}
.al-row-title:hover {
  border-bottom-color: var(--ds-accent, #7c3aed);
}
.al-row-title:focus-visible,
.al-row-go:focus-visible,
.al-random-title:focus-visible,
.al-random-cat:focus-visible,
.al-chip:focus-visible,
.al-latest-all:focus-visible {
  outline: 2px solid var(--ds-accent, #7c3aed);
  outline-offset: 2px;
}
.al-row-meta {
  margin: 4px 0 0;
  font-size: 12.5px;
  color: var(--ds-muted, #6b7280);
  font-variant-numeric: tabular-nums;
}
.al-row-cat,
.al-random-cat {
  color: var(--ds-accent, #7c3aed);
  text-decoration: none;
}
.al-row-shared {
  font-family: var(--ds-mono, monospace);
  font-size: 11.5px;
}
.al-row-go {
  color: var(--ds-muted, #6b7280);
  text-decoration: none;
  padding: 8px 10px;
  transition: color 160ms cubic-bezier(0.2, 0, 0, 1);
}
.al-row-go:hover {
  color: var(--ds-ink, #1a1a2e);
}

.al-random-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px 28px;
  border-top: 1px solid var(--ds-line, #e8e4df);
}
.al-random-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 4px;
  border-bottom: 1px solid var(--ds-line, #e8e4df);
}
.al-random-title {
  color: var(--ds-ink, #1a1a2e);
  font-size: 14px;
  line-height: 1.4;
  text-decoration: none;
  border-bottom: 1px solid transparent;
  transition: border-color 160ms cubic-bezier(0.2, 0, 0, 1);
}
.al-random-title:hover {
  border-bottom-color: var(--ds-accent, #7c3aed);
}
.al-random-meta {
  display: inline-flex;
  gap: 8px;
  font-size: 12px;
  color: var(--ds-muted, #6b7280);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.al-latest-all {
  font-family: var(--ds-ui, inherit);
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ds-accent, #7c3aed);
  text-decoration: none;
}

@media (max-width: 720px) {
  .al-random-list {
    grid-template-columns: 1fr;
  }
  .al-similar-row {
    align-items: flex-start;
  }
}
</style>
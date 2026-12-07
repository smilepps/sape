<script setup>
import { computed } from 'vue'
import { useNuxtApp } from '#app'
import SapeBlock from '@/components/SapeBlock.vue'

const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)

const heroTitle = computed(() =>
  site.value?.heroTitle || site.value?.title || 'Автоблог: выбор, обслуживание, страхование'
)
const heroText = computed(() =>
  site.value?.heroText ||
  site.value?.description ||
  'Разбираем автомобили по-настоящему: тесты на дороге, стоимость владения, обслуживание своими руками и защита от рисков на КАМАЗ-трассе и в городе.'
)

const categories = computed(() => {
  const list = site.value?.categories
  return Array.isArray(list) ? list.filter((c) => c && c.label) : []
})

const articles = computed(() => {
  const tr = site.value?.articleTranslations
  if (!tr || typeof tr !== 'object') return []
  const slugs = Array.isArray(site.value?.featuredArticles) && site.value.featuredArticles.length
    ? site.value.featuredArticles
    : Object.keys(tr)
  return slugs
    .map((slug) => {
      const t = tr[slug]
      if (!t || !t.title) return null
      return { slug, ...t }
    })
    .filter(Boolean)
})

const leadArticle = computed(() => articles.value[0] || null)
const boardArticles = computed(() => articles.value.slice(1))

const issueNumber = computed(() => {
  const start = Date.UTC(2024, 0, 1)
  const days = Math.floor((Date.now() - start) / 86400000)
  return String(((days % 52) + 1)).padStart(2, '0')
})
</script>

<template>
  <div class="avto-home">
    <!-- Masthead -->
    <header class="masthead">
      <div class="masthead__inner">
        <span class="masthead__brand">{{ site?.brand || 'Автоблог' }}</span>
        <span class="masthead__meta">
          <ClientOnly>
            <span class="masthead__issue">Выпуск № {{ issueNumber }}</span>
            <span class="masthead__date">{{ new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) }}</span>
          </ClientOnly>
        </span>
      </div>
    </header>

    <!-- Category strip -->
    <nav v-if="categories.length" class="catstrip" aria-label="Разделы">
      <ul class="catstrip__list">
        <li v-for="cat in categories" :key="cat.id">
          <NuxtLink class="catstrip__link" :to="`/category/${cat.id}`">{{ cat.label }}</NuxtLink>
        </li>
      </ul>
    </nav>

    <!-- Lead spread + numbered board -->
    <section class="spread" aria-label="Главный материал выпуска">
      <div class="spread__inner">
        <article v-if="leadArticle" class="lead">
          <NuxtLink :to="`/article/${leadArticle.slug}`" class="lead__link">
            <div class="lead__media">
              <img
                v-if="leadArticle.image"
                :src="leadArticle.image"
                :alt="leadArticle.imageAlt || leadArticle.title"
                loading="eager"
                class="lead__img"
              />
              <span class="lead__tag mono">{{ leadArticle.categoryLabel || leadArticle.topicLabel || 'Материал' }}</span>
            </div>
            <div class="lead__body">
              <h1 class="lead__title">{{ leadArticle.title }}</h1>
              <p v-if="leadArticle.excerpt" class="lead__excerpt">{{ leadArticle.excerpt }}</p>
              <p class="lead__meta mono">
                <span v-if="leadArticle.datePublished">{{ leadArticle.datePublished }}</span>
                <span v-if="leadArticle.dateModified" class="lead__meta-sep">· обновлено {{ leadArticle.dateModified }}</span>
              </p>
            </div>
          </NuxtLink>
        </article>
        <div v-else class="empty-line">Материалы выпуска готовятся. Загляните через день.</div>

        <aside class="board" aria-label="Мнение редакции">
          <h2 class="board__heading">Мнение редакции</h2>
          <ol v-if="boardArticles.length" class="board__list">
            <li v-for="(art, i) in boardArticles" :key="art.slug" class="board__item">
              <NuxtLink :to="`/article/${art.slug}`" class="board__link">
                <span class="board__num mono" aria-hidden="true">{{ String(i + 1).padStart(2, '0') }}</span>
                <span class="board__text">
                  <span class="board__title">{{ art.title }}</span>
                  <span v-if="art.datePublished" class="board__date mono">{{ art.datePublished }}</span>
                </span>
              </NuxtLink>
            </li>
          </ol>
          <p v-else class="board__empty">В выпуске пока один большой материал.</p>
        </aside>
      </div>
    </section>

    <!-- Horizontal ad banner after lead spread -->
    <div class="adband">
      <SapeBlock :site="site" position="avto-home-after-lead" />
    </div>

    <!-- Secondary compact table -->
    <section v-if="articles.length" class="brief" aria-label="Коротко о главном">
      <div class="brief__inner">
        <h2 class="brief__heading">Коротко о главном</h2>
        <table class="brief__table">
          <tbody>
            <tr v-for="art in articles" :key="art.slug" class="brief__row">
              <td class="brief__cell">
                <NuxtLink :to="`/article/${art.slug}`" class="brief__link">{{ art.title }}</NuxtLink>
              </td>
              <td class="brief__cell brief__cell--label mono">{{ art.categoryLabel || art.topicLabel || 'Авто' }}</td>
              <td class="brief__cell brief__cell--date mono">{{ art.datePublished || '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=PT+Serif:ital,wght@0,400;0,700;1,400&family=Golos+Text:wght@400;500;700&family=JetBrains+Mono:wght@400;600&display=swap');

.avto-home {
  --paper: oklch(0.972 0.009 85);
  --paper-deep: oklch(0.945 0.012 82);
  --ink: oklch(0.24 0.018 255);
  --ink-soft: oklch(0.42 0.015 255);
  --hairline: oklch(0.83 0.012 85);
  --accent: oklch(0.45 0.075 187);
  --accent-ink: oklch(0.36 0.06 187);

  font-family: 'Golos Text', 'Segoe UI', system-ui, sans-serif;
  color: var(--ink);
  background: var(--paper);
  font-size: 16px;
  line-height: 1.6;
}

.mono {
  font-family: 'JetBrains Mono', 'Courier New', monospace;
  font-variant-numeric: tabular-nums;
}

/* Masthead */
.masthead {
  border-bottom: 1px solid var(--ink);
  background: var(--paper);
}
.masthead__inner {
  max-width: 1120px;
  margin: 0 auto;
  padding: 16px 24px;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px 24px;
}
.masthead__brand {
  font-family: 'PT Serif', Georgia, serif;
  font-weight: 700;
  font-size: clamp(20px, 3vw, 26px);
  letter-spacing: -0.02em;
}
.masthead__meta {
  display: flex;
  gap: 16px;
  font-size: 12px;
  color: var(--ink-soft);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

/* Category strip */
.catstrip {
  background: var(--paper-deep);
  border-bottom: 1px solid var(--hairline);
}
.catstrip__list {
  max-width: 1120px;
  margin: 0 auto;
  padding: 0 24px;
  display: flex;
  flex-wrap: wrap;
  list-style: none;
}
.catstrip__link {
  display: flex;
  align-items: center;
  min-height: 44px;
  padding: 8px 16px;
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  color: var(--ink);
  text-decoration: none;
  border-bottom: 2px solid transparent;
  transition: color 180ms cubic-bezier(0.2, 0, 0, 1),
    border-color 180ms cubic-bezier(0.2, 0, 0, 1),
    background-color 180ms cubic-bezier(0.2, 0, 0, 1);
}
.catstrip__link:hover {
  color: var(--accent);
  border-bottom-color: var(--accent);
}

/* Lead spread with diagonal speed-line motif */
.spread {
  background:
    repeating-linear-gradient(
      -24deg,
      oklch(0.9 0.02 187 / 0.16) 0px,
      oklch(0.9 0.02 187 / 0.16) 1px,
      transparent 1px,
      transparent 26px
    ),
    var(--paper);
  border-bottom: 1px solid var(--hairline);
}
.spread__inner {
  max-width: 1120px;
  margin: 0 auto;
  padding: 48px 24px 56px;
  display: grid;
  grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr);
  gap: 48px;
}

.lead__link {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 24px;
  text-decoration: none;
  color: inherit;
}
.lead__media {
  position: relative;
  overflow: hidden;
  background: var(--paper-deep);
  aspect-ratio: 16 / 9;
  border: 1px solid var(--hairline);
}
.lead__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 220ms cubic-bezier(0.2, 0, 0, 1);
}
.lead__link:hover .lead__img {
  transform: scale(1.02);
}
.lead__tag {
  position: absolute;
  left: 0;
  bottom: 0;
  padding: 4px 12px;
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--paper);
  background: var(--accent-ink);
}
.lead__title {
  font-family: 'PT Serif', Georgia, serif;
  font-weight: 700;
  font-size: clamp(28px, 4.5vw, 44px);
  line-height: 1.08;
  letter-spacing: -0.028em;
  margin: 0 0 16px;
  transition: color 180ms cubic-bezier(0.2, 0, 0, 1);
}
.lead__link:hover .lead__title {
  color: var(--accent-ink);
}
.lead__excerpt {
  margin: 0 0 16px;
  color: var(--ink-soft);
  font-size: clamp(15px, 1.6vw, 17px);
}
.lead__excerpt::first-letter {
  float: left;
  font-family: 'PT Serif', Georgia, serif;
  font-weight: 700;
  font-size: 3.2em;
  line-height: 0.85;
  padding-right: 8px;
  color: var(--accent-ink);
}
.lead__meta {
  font-size: 12px;
  color: var(--ink-soft);
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.lead__meta-sep {
  color: var(--accent);
}

.empty-line {
  grid-column: 1 / -1;
  color: var(--ink-soft);
  font-size: 15px;
  border-left: 2px solid var(--accent);
  padding-left: 16px;
}

/* Editorial board */
.board {
  border-top: 2px solid var(--ink);
  padding-top: 16px;
  align-self: start;
}
.board__heading {
  font-family: 'PT Serif', Georgia, serif;
  font-size: 15px;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  margin: 0 0 8px;
}
.board__list {
  list-style: none;
  margin: 0;
  padding: 0;
}
.board__item + .board__item {
  border-top: 1px solid var(--hairline);
}
.board__link {
  display: flex;
  gap: 16px;
  align-items: baseline;
  padding: 12px 0;
  min-height: 44px;
  text-decoration: none;
  color: inherit;
  transition: background-color 180ms cubic-bezier(0.2, 0, 0, 1);
}
.board__link:hover {
  background-color: var(--paper-deep);
}
.board__num {
  font-size: 13px;
  font-weight: 600;
  color: var(--accent);
  flex-shrink: 0;
}
.board__text {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.board__title {
  font-weight: 500;
  font-size: 15px;
  line-height: 1.35;
  transition: color 180ms cubic-bezier(0.2, 0, 0, 1);
}
.board__link:hover .board__title {
  color: var(--accent-ink);
}
.board__date {
  font-size: 11px;
  color: var(--ink-soft);
}
.board__empty {
  font-size: 14px;
  color: var(--ink-soft);
  margin: 0;
}

/* Ad band */
.adband {
  max-width: 1120px;
  margin: 0 auto;
  padding: 32px 24px;
  border-bottom: 1px solid var(--hairline);
}

/* Compact table */
.brief {
  background: var(--paper-deep);
}
.brief__inner {
  max-width: 1120px;
  margin: 0 auto;
  padding: 48px 24px 64px;
}
.brief__heading {
  font-family: 'PT Serif', Georgia, serif;
  font-size: clamp(20px, 2.6vw, 26px);
  letter-spacing: -0.02em;
  margin: 0 0 16px;
}
.brief__table {
  width: 100%;
  border-collapse: collapse;
}
.brief__row {
  border-top: 1px solid var(--hairline);
}
.brief__row:last-child {
  border-bottom: 1px solid var(--hairline);
}
.brief__cell {
  padding: 12px 8px;
  vertical-align: baseline;
}
.brief__cell--label,
.brief__cell--date {
  white-space: nowrap;
  font-size: 12px;
  color: var(--ink-soft);
}
.brief__link {
  font-weight: 500;
  color: inherit;
  text-decoration: none;
  display: inline-block;
  padding: 8px 0;
  min-height: 44px;
  transition: color 180ms cubic-bezier(0.2, 0, 0, 1);
}
.brief__link:hover {
  color: var(--accent);
}
.brief__link:focus-visible,
.board__link:focus-visible,
.catstrip__link:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

/* Mobile */
@media (max-width: 860px) {
  .spread__inner {
    grid-template-columns: minmax(0, 1fr);
    gap: 40px;
    padding: 32px 16px 40px;
  }
  .masthead__inner,
  .catstrip__list,
  .adband,
  .brief__inner {
    padding-left: 16px;
    padding-right: 16px;
  }
  .brief__cell--label {
    display: none;
  }
}
@media (max-width: 480px) {
  .brief__cell--date {
    display: none;
  }
}
</style>
<script setup>
import { computed } from 'vue'
import { useNuxtApp } from '#app'
import SapeBlock from '@/components/SapeBlock.vue'

const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)

const articles = computed(() => {
  const t = site.value?.articleTranslations || {}
  const slugs = site.value?.featuredArticles?.length
    ? site.value.featuredArticles
    : Object.keys(t)
  return slugs
    .map((slug) => ({ slug, ...(t[slug] || {}) }))
    .filter((a) => a.title)
})

const lead = computed(() => articles.value[0] || null)
const secondary = computed(() => articles.value.slice(1))
const categories = computed(() => site.value?.categories || [])
const homeFaq = computed(() => site.value?.homeFaq || [])

const brand = computed(() => site.value?.brand || site.value?.title || site.value?.topic || 'Недвижимость')
const heroTitle = computed(() => site.value?.heroTitle || 'Квартиры и дома: проверка, цены, сделка')
const heroText = computed(() => site.value?.heroText || site.value?.description || '')

const faqItem = (item) => ({
  q: item?.q || item?.question || '',
  a: item?.a || item?.answer || ''
})

function formatDate(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`
}
</script>

<template>
  <div class="re-home">
    <ClientOnly>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
      <link
        href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Manrope:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap"
        rel="stylesheet"
      />
      <template #fallback>
        <span aria-hidden="true"></span>
      </template>
    </ClientOnly>

    <!-- Шапка -->
    <header class="masthead">
      <div class="masthead__inner">
        <a href="/" class="masthead__brand">{{ brand }}</a>
        <nav v-if="site?.navSections?.length" class="masthead__nav" aria-label="Разделы">
          <a
            v-for="s in site.navSections.slice(0, 4)"
            :key="s.id || s.href || s.label"
            :href="s.href || '#'"
            class="masthead__link"
          >{{ s.label }}</a>
        </nav>
      </div>
    </header>

    <!-- Лид: асимметричная сетка — крупный первый материал + компактная колонка -->
    <section class="lead">
      <div class="lead__inner">
        <div class="lead__copy">
          <h1 class="lead__title">{{ heroTitle }}</h1>
          <p v-if="heroText" class="lead__text">{{ heroText }}</p>
          <a
            v-if="site?.heroButton?.href"
            :href="site.heroButton.href"
            class="lead__cta"
          >{{ site.heroButton.label || 'Смотреть подборку' }}</a>
        </div>

        <article v-if="lead" class="lead__feature">
          <div class="feature__media">
            <img
              v-if="lead.image"
              :src="lead.image"
              :alt="lead.imageAlt || lead.title"
              loading="eager"
            />
            <div v-else class="feature__placeholder" aria-hidden="true">
              <svg viewBox="0 0 400 260" preserveAspectRatio="none">
                <path d="M0 260 L0 120 L90 60 L180 120 L180 260 Z" fill="none" stroke="currentColor" stroke-width="1.5" />
                <path d="M200 260 L200 90 L300 30 L400 90 L400 260 Z" fill="none" stroke="currentColor" stroke-width="1.5" />
                <path d="M30 150 h40 M100 150 h40 M230 130 h40 M300 130 h40 M230 170 h40 M300 170 h40" stroke="currentColor" stroke-width="1" />
              </svg>
            </div>
          </div>
          <div class="feature__body">
            <p class="feature__meta">
              <span class="meta-chip">{{ lead.categoryLabel || site?.topic || 'Обзор' }}</span>
              <span v-if="lead.datePublished" class="meta-date">{{ formatDate(lead.datePublished) }}</span>
            </p>
            <h2 class="feature__title">
              <NuxtLink :to="`/article/${lead.slug}`" class="feature__link">{{ lead.title }}</NuxtLink>
            </h2>
            <p v-if="lead.excerpt" class="feature__excerpt">{{ lead.excerpt }}</p>
          </div>
        </article>
      </div>
    </section>

    <!-- Строка категорий: тонкая линия, текстовые ссылки-фильтры -->
    <section v-if="categories.length" class="filterbar">
      <div class="filterbar__inner">
        <span class="filterbar__label">Направления</span>
        <nav class="filterbar__row" aria-label="Категории">
          <NuxtLink
            v-for="c in categories"
            :key="c.id"
            :to="`/category/${c.id}`"
            class="filterbar__item"
          >{{ c.label }}</NuxtLink>
        </nav>
      </div>
    </section>

    <!-- Лента объявлений: компактные строки с ценовыми/метаданными строками -->
    <section class="feed">
      <div class="feed__inner">
        <h2 class="feed__heading">Свежие материалы</h2>

        <ol v-if="secondary.length" class="feed__list">
          <li v-for="(item, i) in secondary" :key="item.slug" class="feed__row">
            <div class="feed__num" aria-hidden="true">{{ String(i + 2).padStart(2, '0') }}</div>
            <div class="feed__content">
              <h3 class="feed__title">
                <NuxtLink :to="`/article/${item.slug}`" class="feed__link">{{ item.title }}</NuxtLink>
              </h3>
              <p v-if="item.excerpt" class="feed__excerpt">{{ item.excerpt }}</p>
              <div class="feed__meta">
                <span v-if="item.categoryLabel" class="meta-chip">{{ item.categoryLabel }}</span>
                <span v-if="item.topicLabel" class="meta-topic">{{ item.topicLabel }}</span>
                <span v-if="item.datePublished" class="meta-date">{{ formatDate(item.datePublished) }}</span>
              </div>
            </div>
          </li>
        </ol>
        <p v-else class="feed__empty">Материалы пока готовятся. Загляните позже.</p>

        <!-- Рекламный слот внутри ленты, после второй строки -->
        <SapeBlock
          v-if="secondary.length >= 2"
          :site="site"
          position="real-estate-feed-after-two"
        />
      </div>
    </section>

    <!-- FAQ: компактные раскрывающиеся строки -->
    <section v-if="homeFaq.length" class="faq">
      <div class="faq__inner">
        <h2 class="faq__heading">Частые вопросы</h2>
        <div class="faq__list">
          <details v-for="(item, i) in homeFaq" :key="i" class="faq__item">
            <summary class="faq__q">{{ faqItem(item).q }}</summary>
            <p class="faq__a">{{ faqItem(item).a }}</p>
          </details>
        </div>
      </div>
    </section>

    <footer class="footer">
      <div class="footer__inner">
        <span class="footer__brand">{{ brand }}</span>
        <span v-if="site?.domain" class="footer__domain">{{ site.domain }}</span>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.re-home {
  --paper: oklch(0.975 0.007 85);
  --surface: oklch(0.945 0.01 85);
  --ink: oklch(0.26 0.015 65);
  --ink-soft: oklch(0.44 0.02 70);
  --line: oklch(0.82 0.012 80);
  --accent: oklch(0.42 0.09 158);
  --accent-ink: oklch(0.97 0.01 100);
  --serif: 'Cormorant Garamond', 'PT Serif', Georgia, serif;
  --sans: 'Manrope', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, 'SFMono-Regular', Consolas, monospace;

  background: var(--paper);
  color: var(--ink);
  font-family: var(--sans);
  font-size: 1rem;
  line-height: 1.6;
}

/* Архитектурная линейная подложка: тонкие линии фасадов */
.lead {
  background-image:
    linear-gradient(to bottom, oklch(0.955 0.009 85 / 0), var(--paper)),
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='160' viewBox='0 0 120 160'%3E%3Cg fill='none' stroke='oklch(0.42 0.09 158 / 0.10)' stroke-width='1'%3E%3Cpath d='M10 150 V70 L40 45 L70 70 V150'/%3E%3Cpath d='M85 150 V90 H115 V150'/%3E%3Cpath d='M20 90 h10 M45 90 h10 M92 105 h8 M102 105 h8'/%3E%3C/g%3E%3C/svg%3E");
  background-size: auto, 120px 160px;
}

.masthead__inner,
.lead__inner,
.filterbar__inner,
.feed__inner,
.faq__inner,
.footer__inner {
  max-width: 1040px;
  margin: 0 auto;
  padding-left: 24px;
  padding-right: 24px;
}

.masthead {
  border-bottom: 1px solid var(--line);
}
.masthead__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  min-height: 64px;
  flex-wrap: wrap;
}
.masthead__brand {
  font-family: var(--serif);
  font-size: 1.25rem;
  font-weight: 700;
  letter-spacing: 0.01em;
  color: var(--ink);
  text-decoration: none;
}
.masthead__nav {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}
.masthead__link {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 12px;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--ink-soft);
  text-decoration: none;
  border-radius: 4px;
  transition: background-color 180ms cubic-bezier(0.2, 0, 0, 1), color 180ms cubic-bezier(0.2, 0, 0, 1);
}
.masthead__link:hover {
  background-color: oklch(0.42 0.09 158 / 0.08);
  color: var(--accent);
}
.masthead__link:focus-visible,
.filterbar__item:focus-visible,
.feature__link:focus-visible,
.feed__link:focus-visible,
.lead__cta:focus-visible,
.masthead__brand:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

/* Лид-секция */
.lead__inner {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  gap: 48px;
  padding-top: 64px;
  padding-bottom: 64px;
  align-items: start;
}
.lead__title {
  font-family: var(--serif);
  font-size: clamp(2rem, 4.5vw, 3.25rem);
  font-weight: 600;
  line-height: 1.08;
  letter-spacing: -0.025em;
  margin: 0 0 24px;
}
.lead__text {
  color: var(--ink-soft);
  margin: 0 0 32px;
  max-width: 42ch;
}
.lead__cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 48px;
  padding: 0 24px;
  background-color: var(--accent);
  color: var(--accent-ink);
  font-weight: 600;
  font-size: 0.9375rem;
  text-decoration: none;
  border-radius: 2px;
  transition: transform 180ms cubic-bezier(0.2, 0, 0, 1), background-color 180ms cubic-bezier(0.2, 0, 0, 1);
}
.lead__cta:hover {
  background-color: oklch(0.36 0.09 158);
  transform: translateY(-1px);
}

/* Лид-материал */
.feature__media {
  aspect-ratio: 16 / 10;
  overflow: hidden;
  border: 1px solid var(--line);
  background-color: var(--surface);
}
.feature__media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.feature__placeholder {
  width: 100%;
  height: 100%;
  color: oklch(0.42 0.09 158 / 0.35);
}
.feature__placeholder svg {
  width: 100%;
  height: 100%;
}
.feature__body {
  padding-top: 24px;
}
.feature__meta {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0 0 12px;
}
.meta-chip {
  font-family: var(--mono);
  font-size: 0.6875rem;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--accent);
  border-bottom: 1px solid var(--accent);
  padding-bottom: 2px;
}
.meta-date,
.meta-topic {
  font-family: var(--mono);
  font-size: 0.75rem;
  color: var(--ink-soft);
  font-variant-numeric: tabular-nums;
}
.feature__title {
  font-family: var(--serif);
  font-size: clamp(1.5rem, 2.6vw, 2rem);
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: -0.02em;
  margin: 0 0 12px;
}
.feature__link {
  color: var(--ink);
  text-decoration: none;
  background-image: linear-gradient(var(--accent), var(--accent));
  background-size: 0% 1px;
  background-repeat: no-repeat;
  background-position: 0 100%;
  transition: background-size 200ms cubic-bezier(0.2, 0, 0, 1);
}
.feature__link:hover {
  background-size: 100% 1px;
}
.feature__excerpt {
  color: var(--ink-soft);
  margin: 0;
  max-width: 56ch;
}

/* Строка категорий */
.filterbar {
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  background-color: var(--surface);
}
.filterbar__inner {
  display: flex;
  align-items: center;
  gap: 24px;
  padding-top: 8px;
  padding-bottom: 8px;
  flex-wrap: wrap;
}
.filterbar__label {
  font-family: var(--mono);
  font-size: 0.6875rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--ink-soft);
}
.filterbar__row {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.filterbar__item {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 16px;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--ink);
  text-decoration: none;
  border: 1px solid transparent;
  border-radius: 2px;
  transition: border-color 180ms cubic-bezier(0.2, 0, 0, 1), background-color 180ms cubic-bezier(0.2, 0, 0, 1);
}
.filterbar__item:hover {
  border-color: var(--accent);
  background-color: oklch(0.42 0.09 158 / 0.07);
}

/* Лента */
.feed {
  padding-top: 64px;
  padding-bottom: 64px;
}
.feed__heading {
  font-family: var(--serif);
  font-size: clamp(1.375rem, 2.2vw, 1.75rem);
  font-weight: 600;
  letter-spacing: -0.02em;
  margin: 0 0 32px;
}
.feed__list {
  list-style: none;
  margin: 0;
  padding: 0;
}
.feed__row {
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr);
  gap: 16px;
  padding: 24px 0;
  border-top: 1px solid var(--line);
}
.feed__row:last-child {
  border-bottom: 1px solid var(--line);
}
.feed__num {
  font-family: var(--mono);
  font-size: 0.875rem;
  color: var(--ink-soft);
  font-variant-numeric: tabular-nums;
  padding-top: 4px;
}
.feed__title {
  font-family: var(--serif);
  font-size: 1.25rem;
  font-weight: 600;
  letter-spacing: -0.015em;
  margin: 0 0 8px;
}
.feed__link {
  color: var(--ink);
  text-decoration: none;
  background-image: linear-gradient(var(--accent), var(--accent));
  background-size: 0% 1px;
  background-repeat: no-repeat;
  background-position: 0 100%;
  transition: background-size 200ms cubic-bezier(0.2, 0, 0, 1);
}
.feed__link:hover {
  background-size: 100% 1px;
}
.feed__excerpt {
  color: var(--ink-soft);
  font-size: 0.9375rem;
  margin: 0 0 12px;
  max-width: 62ch;
}
.feed__meta {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}
.feed__empty {
  color: var(--ink-soft);
  border-top: 1px solid var(--line);
  padding-top: 24px;
  font-size: 0.9375rem;
}

/* FAQ */
.faq {
  background-color: var(--surface);
  border-top: 1px solid var(--line);
  padding-top: 56px;
  padding-bottom: 56px;
}
.faq__heading {
  font-family: var(--serif);
  font-size: clamp(1.25rem, 2vw, 1.625rem);
  font-weight: 600;
  letter-spacing: -0.02em;
  margin: 0 0 24px;
}
.faq__item {
  border-top: 1px solid var(--line);
}
.faq__item:last-child {
  border-bottom: 1px solid var(--line);
}
.faq__q {
  list-style: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 56px;
  padding: 8px 0;
  font-weight: 600;
  font-size: 0.9375rem;
}
.faq__q::-webkit-details-marker {
  display: none;
}
.faq__q::after {
  content: '+';
  font-family: var(--mono);
  font-size: 1.125rem;
  color: var(--accent);
  transition: transform 180ms cubic-bezier(0.2, 0, 0, 1);
}
.faq__item[open] .faq__q::after {
  transform: rotate(45deg);
}
.faq__a {
  color: var(--ink-soft);
  font-size: 0.9375rem;
  margin: 0 0 16px;
  max-width: 68ch;
}

/* Подвал */
.footer {
  border-top: 1px solid var(--line);
}
.footer__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 72px;
  flex-wrap: wrap;
}
.footer__brand {
  font-family: var(--serif);
  font-weight: 700;
}
.footer__domain {
  font-family: var(--mono);
  font-size: 0.75rem;
  color: var(--ink-soft);
}

/* Мобильная перестройка */
@media (max-width: 860px) {
  .lead__inner {
    grid-template-columns: 1fr;
    gap: 40px;
    padding-top: 48px;
    padding-bottom: 48px;
  }
}

@media (max-width: 480px) {
  .masthead__inner,
  .lead__inner,
  .filterbar__inner,
  .feed__inner,
  .faq__inner,
  .footer__inner {
    padding-left: 16px;
    padding-right: 16px;
  }
  .feed__row {
    grid-template-columns: 32px minmax(0, 1fr);
    gap: 8px;
  }
  .filterbar__item {
    padding: 0 12px;
  }
}
</style>
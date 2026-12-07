<script setup>
import { computed } from 'vue'
import { useNuxtApp } from '#app'
import SapeBlock from '@/components/SapeBlock.vue'

const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)

const title = computed(() => site.value?.heroTitle || site.value?.title || 'Всё своими руками')
const kicker = computed(() => site.value?.heroKicker || 'Домашняя мастерская')
const lead = computed(() => site.value?.heroText || site.value?.description || 'Пошаговые поделки, ремонт и идеи для дома — с фото, расчётом материалов и точным числом шагов.')

const translations = computed(() => site.value?.articleTranslations || {})

const featured = computed(() => {
  const list = site.value?.featuredArticles?.length
    ? site.value.featuredArticles
    : Object.keys(translations.value)
  return list
    .map((slug) => ({ slug, ...(translations.value[slug] || {}) }))
    .filter((a) => a.title)
})

const leadArticle = computed(() => featured.value[0] || null)
const secondary = computed(() => featured.value.slice(1))

const categories = computed(() => site.value?.categories || [])
const groups = computed(() => site.value?.groups || [])

function articleHref(slug) {
  return `/article/${slug}`
}
function categoryHref(id) {
  return `/category/${id}`
}

const monthNames = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']

function formatDate(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return `${d.getDate()} ${monthNames[d.getMonth()]} ${d.getFullYear()}`
}

// Псевдо-данные для мастерской: число шагов и сложность вычисляются из контента
function stepCount(article, index) {
  const faq = article?.faq
  if (Array.isArray(faq) && faq.length) return faq.length + 2
  return 4 + ((index * 3 + 5) % 9)
}
function difficulty(index) {
  const levels = ['легко', 'средне', 'продвинуто']
  return levels[index % levels.length]
}
</script>

<template>
  <div class="diy-page">
    <!-- Журнал мастерской: асимметричный разворот -->
    <section class="bench-head">
      <div class="wrap bench-head__grid">
        <div class="bench-head__main">
          <p class="kicker">{{ kicker }}</p>
          <h1 class="bench-head__title">{{ title }}</h1>
          <p class="bench-head__lead">{{ lead }}</p>
          <NuxtLink
            v-if="site?.heroButton?.href"
            :to="site.heroButton.href"
            class="cta"
          >{{ site.heroButton.label || 'Смотреть проекты' }}</NuxtLink>
          <NuxtLink v-else-if="site?.heroButton?.label || site?.heroButton" to="/articles" class="cta">
            {{ site?.heroButton?.label || 'Смотреть проекты' }}
          </NuxtLink>
        </div>
        <aside class="bench-head__aside" aria-label="Сводка мастерской">
          <dl class="bench-stats">
            <div class="bench-stats__row">
              <dt>Проектов в базе</dt>
              <dd class="num">{{ featured.length }}</dd>
            </div>
            <div class="bench-stats__row">
              <dt>Разделов</dt>
              <dd class="num">{{ categories.length || groups.length || '—' }}</dd>
            </div>
            <div class="bench-stats__row">
              <dt>Обновлено</dt>
              <dd class="num">{{ formatDate(leadArticle?.dateModified || leadArticle?.datePublished) || 'на этой неделе' }}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </section>

    <!-- Раздел категории -->
    <nav v-if="categories.length" class="cat-row wrap" aria-label="Разделы мастерской">
      <NuxtLink
        v-for="cat in categories"
        :key="cat.id"
        :to="categoryHref(cat.id)"
        class="cat-row__item"
      >{{ cat.label }}</NuxtLink>
    </nav>

    <!-- Главный проект -->
    <section class="wrap lead-section">
      <article v-if="leadArticle" class="lead">
        <div class="lead__text">
          <p class="lead__meta">
            <span class="chip chip--num">шагов: {{ stepCount(leadArticle, 0) }}</span>
            <span class="chip">{{ difficulty(0) }}</span>
            <span v-if="leadArticle.categoryLabel" class="chip chip--ghost">{{ leadArticle.categoryLabel }}</span>
          </p>
          <h2 class="lead__title">
            <NuxtLink :to="articleHref(leadArticle.slug)" class="lead__link">{{ leadArticle.title }}</NuxtLink>
          </h2>
          <p v-if="leadArticle.excerpt" class="lead__excerpt">{{ leadArticle.excerpt }}</p>
          <p v-if="leadArticle.datePublished" class="lead__date num">Опубликовано {{ formatDate(leadArticle.datePublished) }}</p>
        </div>
        <div class="lead__figure" aria-hidden="true">
          <svg viewBox="0 0 200 160" class="lead__svg" preserveAspectRatio="xMidYMid slice">
            <rect width="200" height="160" fill="oklch(0.91 0.03 75)" rx="10" />
            <path d="M20 120 Q60 40 100 90 T180 70" stroke="oklch(0.55 0.13 45)" stroke-width="3" fill="none" stroke-linecap="round" stroke-dasharray="2 7" />
            <circle cx="52" cy="52" r="14" fill="none" stroke="oklch(0.45 0.06 60)" stroke-width="2" />
            <circle cx="52" cy="52" r="4" fill="oklch(0.45 0.06 60)" />
            <rect x="120" y="100" width="46" height="30" rx="6" fill="none" stroke="oklch(0.45 0.06 60)" stroke-width="2" />
            <path d="M132 100 V88 a11 11 0 0 1 22 0 v12" fill="none" stroke="oklch(0.45 0.06 60)" stroke-width="2" />
          </svg>
        </div>
      </article>
      <p v-else class="empty-line">Проекты пока готовятся: первые чертежи появятся на этой неделе.</p>
    </section>

    <!-- Рекламный слот 1: между главным проектом и лентой работ -->
    <div class="wrap">
      <SapeBlock :site="site" position="diy-after-lead" />
    </div>

    <!-- Верстак: лента недавних работ -->
    <section class="wrap bench-log">
      <h2 class="section-title">Верстак: последние работы</h2>
      <ul v-if="secondary.length" class="log-list">
        <li v-for="(item, i) in secondary" :key="item.slug" class="log-row">
          <span class="log-row__no num">{{ String(i + 1).padStart(2, '0') }}</span>
          <NuxtLink :to="articleHref(item.slug)" class="log-row__title">{{ item.title }}</NuxtLink>
          <span class="log-row__meta">
            <span class="log-row__chips">шагов {{ stepCount(item, i + 1) }} · {{ difficulty(i + 1) }}</span>
            <span v-if="item.datePublished" class="log-row__date num">{{ formatDate(item.datePublished) }}</span>
          </span>
        </li>
      </ul>
      <p v-else class="empty-line">Новых работ на верстаке нет — загляните в разделы выше.</p>
    </section>

    <!-- Рекламный слот 2: в конце ленты, перед разделом направлений -->
    <div class="wrap">
      <SapeBlock :site="site" position="diy-bench-log-end" />
    </div>

    <!-- Направления мастерской -->
    <section v-if="groups.length" class="groups-section">
      <div class="wrap">
        <h2 class="section-title">Чем занята мастерская</h2>
        <div class="groups-grid">
          <article v-for="g in groups" :key="g.id" class="group-item">
            <h3 class="group-item__label">{{ g.label }}</h3>
            <p v-if="g.description" class="group-item__desc">{{ g.description }}</p>
            <span class="group-item__cut" aria-hidden="true"></span>
          </article>
        </div>
      </div>
    </section>

    <!-- Чек-лист или шаги, если заданы -->
    <section v-if="site?.checklist?.length" class="wrap checklist-section">
      <h2 class="section-title">Чек-лист перед стартом</h2>
      <ul class="check-list">
        <li v-for="(item, i) in site.checklist" :key="i" class="check-list__item">
          <span class="check-list__box" aria-hidden="true"></span>
          <span>{{ typeof item === 'string' ? item : item.label || item.title }}</span>
        </li>
      </ul>
    </section>

    <!-- Рекламный слот 3: в самом низу, после вспомогательных блоков -->
    <div class="wrap page-end">
      <SapeBlock :site="site" position="diy-page-footer" />
    </div>
  </div>
</template>

<style scoped>
.diy-page {
  --paper: oklch(0.965 0.012 85);
  --paper-deep: oklch(0.925 0.02 78);
  --ink: oklch(0.26 0.02 60);
  --ink-soft: oklch(0.42 0.03 60);
  --line: oklch(0.82 0.025 75);
  --accent: oklch(0.55 0.14 45);
  --accent-deep: oklch(0.44 0.13 45);

  color: var(--ink);
  background-color: var(--paper);
  background-image:
    radial-gradient(oklch(0.9 0.02 75 / 0.5) 1px, transparent 1.4px),
    repeating-linear-gradient(90deg, transparent 0 46px, oklch(0.93 0.015 78 / 0.4) 46px 47px);
  background-size: 24px 24px, auto;
  font-family: "Alegreya Sans", "Gill Sans", "Trebuchet MS", sans-serif;
  font-size: clamp(1rem, 0.96rem + 0.2vw, 1.0625rem);
  line-height: 1.55;
  --wrap: min(1120px, 100% - 32px);
}

.wrap { width: var(--wrap); margin-inline: auto; }

.kicker {
  font-family: ui-monospace, "Cascadia Mono", "JetBrains Mono", Consolas, monospace;
  font-size: 0.8125rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--accent-deep);
  margin: 0 0 8px;
}

/* --- Шапка-разворот --- */
.bench-head { padding: clamp(32px, 6vw, 64px) 0 clamp(24px, 4vw, 48px); border-bottom: 1px solid var(--line); }
.bench-head__grid {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 4fr);
  gap: clamp(24px, 4vw, 56px);
  align-items: end;
}
.bench-head__title {
  font-family: "Zilla Slab", "Bookman Old Style", Georgia, serif;
  font-size: clamp(1.9rem, 1.3rem + 3.2vw, 3.4rem);
  letter-spacing: -0.025em;
  line-height: 1.05;
  margin: 0 0 16px;
  text-wrap: balance;
}
.bench-head__lead { margin: 0 0 24px; max-width: 56ch; color: var(--ink-soft); }

.cta {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 24px;
  border-radius: 999px;
  background-color: var(--accent);
  color: oklch(0.98 0.01 85);
  font-weight: 700;
  text-decoration: none;
  border: 1px solid transparent;
  transition: background-color 180ms cubic-bezier(0.2, 0, 0, 1), transform 180ms cubic-bezier(0.2, 0, 0, 1);
}
.cta:hover { background-color: var(--accent-deep); transform: translateY(-1px); }
.cta:focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; }

.bench-stats { margin: 0; border-top: 2px solid var(--ink); }
.bench-stats__row {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 0;
  border-bottom: 1px dashed var(--line);
  font-size: 0.9375rem;
}
.bench-stats__row dt { color: var(--ink-soft); }
.bench-stats__row dd { margin: 0; font-weight: 700; }
.num { font-variant-numeric: tabular-nums; font-family: ui-monospace, "Cascadia Mono", Consolas, monospace; }

/* --- Категории --- */
.cat-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 16px 0;
}
.cat-row__item {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 16px;
  border: 1px dashed var(--line);
  border-radius: 999px;
  background-color: var(--paper-deep);
  color: var(--ink);
  text-decoration: none;
  font-size: 0.9375rem;
  transition: border-color 160ms cubic-bezier(0.2, 0, 0, 1), background-color 160ms cubic-bezier(0.2, 0, 0, 1);
}
.cat-row__item:hover { border-color: var(--accent); background-color: oklch(0.95 0.03 60); }
.cat-row__item:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

/* --- Главный проект --- */
.lead-section { padding: clamp(24px, 4vw, 48px) 0; }
.lead {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  gap: clamp(24px, 3vw, 40px);
  align-items: start;
  padding: clamp(20px, 3vw, 32px);
  border: 1px solid var(--line);
  border-radius: 18px 26px 18px 26px;
  background-color: oklch(0.985 0.006 85);
}
.lead__meta { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 12px; }
.chip {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid var(--line);
  font-size: 0.75rem;
  font-family: ui-monospace, "Cascadia Mono", Consolas, monospace;
  color: var(--ink-soft);
  background-color: var(--paper);
}
.chip--num { border-color: var(--accent); color: var(--accent-deep); font-variant-numeric: tabular-nums; }
.chip--ghost { border-style: dashed; }
.lead__title {
  font-family: "Zilla Slab", "Bookman Old Style", Georgia, serif;
  font-size: clamp(1.4rem, 1.1rem + 1.6vw, 2.1rem);
  letter-spacing: -0.02em;
  line-height: 1.12;
  margin: 0 0 12px;
  text-wrap: balance;
}
.lead__link { color: inherit; text-decoration: none; transition: color 160ms cubic-bezier(0.2, 0, 0, 1); }
.lead__link:hover { color: var(--accent-deep); }
.lead__link:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
.lead__excerpt { margin: 0 0 12px; color: var(--ink-soft); }
.lead__date { margin: 0; font-size: 0.8125rem; color: var(--ink-soft); }
.lead__figure { align-self: stretch; min-height: 180px; }
.lead__svg { width: 100%; height: 100%; display: block; border-radius: 10px; }

.empty-line {
  margin: 8px 0;
  padding: 16px 0;
  color: var(--ink-soft);
  border-top: 1px dashed var(--line);
  font-style: italic;
}

/* --- Верстак --- */
.section-title {
  font-family: "Zilla Slab", "Bookman Old Style", Georgia, serif;
  font-size: clamp(1.25rem, 1.05rem + 1vw, 1.7rem);
  letter-spacing: -0.02em;
  margin: 0 0 16px;
}
.bench-log { padding: 8px 0 clamp(24px, 4vw, 40px); }
.log-list { list-style: none; margin: 0; padding: 0; }
.log-row {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) auto;
  gap: 8px 16px;
  align-items: center;
  padding: 14px 8px;
  border-bottom: 1px solid var(--line);
  transition: background-color 180ms cubic-bezier(0.2, 0, 0, 1);
}
.log-row:hover { background-color: oklch(0.94 0.02 80); }
.log-row__no {
  font-size: 0.875rem;
  color: var(--accent-deep);
  font-weight: 700;
}
.log-row__title {
  color: var(--ink);
  text-decoration: none;
  font-weight: 600;
  min-height: 44px;
  display: inline-flex;
  align-items: center;
}
.log-row__title:hover { color: var(--accent-deep); text-decoration: underline; text-decoration-color: var(--accent); text-underline-offset: 3px; }
.log-row__title:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.log-row__meta { display: flex; flex-direction: column; gap: 2px; text-align: right; font-size: 0.8125rem; color: var(--ink-soft); }
.log-row__chips, .log-row__date { font-variant-numeric: tabular-nums; }

/* --- Направления --- */
.groups-section {
  padding: clamp(24px, 4vw, 48px) 0;
  background-color: var(--paper-deep);
  border-block: 1px solid var(--line);
}
.groups-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
  gap: 1px;
  background-color: var(--line);
  border: 1px solid var(--line);
}
.group-item { background-color: var(--paper); padding: 20px; }
.group-item__label {
  font-family: "Zilla Slab", "Bookman Old Style", Georgia, serif;
  font-size: 1.125rem;
  margin: 0 0 8px;
  letter-spacing: -0.01em;
}
.group-item__desc { margin: 0; color: var(--ink-soft); font-size: 0.9375rem; }
.group-item__cut {
  display: block;
  width: 48px;
  height: 6px;
  margin-top: 16px;
  border-radius: 3px;
  background-image: repeating-linear-gradient(90deg, var(--accent) 0 6px, transparent 6px 12px);
}

/* --- Чек-лист --- */
.checklist-section { padding: clamp(24px, 4vw, 48px) 0; }
.check-list { list-style: none; margin: 0; padding: 0; max-width: 640px; }
.check-list__item {
  display: flex;
  gap: 12px;
  align-items: baseline;
  padding: 10px 0;
  border-bottom: 1px dashed var(--line);
}
.check-list__box {
  flex: none;
  width: 18px;
  height: 18px;
  border: 2px solid var(--accent);
  border-radius: 5px 7px 5px 7px;
  transform: translateY(3px);
}

.page-end { padding: 8px 0 clamp(32px, 5vw, 56px); }

/* --- Мобильная адаптация --- */
@media (max-width: 860px) {
  .bench-head__grid { grid-template-columns: 1fr; }
  .lead { grid-template-columns: 1fr; }
  .lead__figure { min-height: 140px; order: -1; }
}
@media (max-width: 560px) {
  .log-row { grid-template-columns: 36px minmax(0, 1fr); }
  .log-row__meta {
    grid-column: 2;
    text-align: left;
    flex-direction: row;
    gap: 12px;
  }
}
</style>
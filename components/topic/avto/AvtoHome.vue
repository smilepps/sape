<script setup>
import { computed } from 'vue'
import { useNuxtApp } from '#app'
import { formatArticleDate } from '@/composables/article-date'
import SapeBlock from '@/components/SapeBlock.vue'

const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)

const allArticles = computed(() => {
  const tr = site.value?.articleTranslations
  if (!tr || typeof tr !== 'object') return []
  return Object.entries(tr)
    .filter(([, a]) => a && !a.hidden && a.title)
    .map(([slug, a]) => ({ slug, ...a }))
})

const byDateDesc = (a, b) => String(b.datePublished || '').localeCompare(String(a.datePublished || ''))

const newsArticles = computed(() =>
  allArticles.value
    .filter((a) => a.category === 'news' || a.categoryLabel === 'Новости')
    .sort(byDateDesc),
)

const freshArticles = computed(() => [...allArticles.value].sort(byDateDesc).slice(0, 9))

const leadArticle = computed(() =>
  [...allArticles.value].filter((a) => a.category !== 'news' && a.categoryLabel !== 'Новости').sort(byDateDesc)[0] || null,
)

const sectionCards = computed(() => {
  const cats = Array.isArray(site.value?.categories) ? site.value.categories : []
  return cats
    .filter((c) => c && c.id && c.label && c.id !== 'news')
    .map((c) => ({
      id: c.id,
      label: c.label,
      description: c.description || '',
      count: allArticles.value.filter(
        (a) => a.category === c.id || String(a.categoryLabel || '').toLowerCase() === String(c.label).toLowerCase(),
      ).length,
    }))
    .filter((c) => c.count > 0)
})

const newsCount = computed(() => newsArticles.value.length)
const totalLabel = computed(() => {
  const n = allArticles.value.length
  return String(n).padStart(2, '0')
})

const heroTitle = computed(() => site.value?.heroTitle || 'Автоблог: выбор машины, обслуживание, страхование')
const heroKicker = computed(() => site.value?.heroKicker || site.value?.tagline || '')
const heroText = computed(() => site.value?.heroText || site.value?.description || '')

const fmtDate = formatArticleDate
</script>

<template>
  <div class="avto-home">
    <!-- ===== COCKPIT: интро + спидометр ===== -->
    <section class="cockpit" aria-label="Обзор журнала">
      <div class="cockpit__inner">
        <div class="cockpit__copy">
          <p v-if="heroKicker" class="cockpit__kicker">{{ heroKicker }}</p>
          <h1 class="cockpit__title">{{ heroTitle }}</h1>
          <p v-if="heroText" class="cockpit__text">{{ heroText }}</p>
          <div class="cockpit__actions">
            <NuxtLink class="btn btn--solid" to="/catalog">Все материалы</NuxtLink>
            <NuxtLink v-if="newsCount" class="btn btn--ghost" :to="'/news'">
              Новости <span class="btn__count">{{ String(newsCount).padStart(2, '0') }}</span>
            </NuxtLink>
          </div>
        </div>

        <div class="gauge" role="img" :aria-label="`Материалов на сайте: ${allArticles.length}`">
          <div class="gauge__ring" aria-hidden="true">
            <div class="gauge__ticks"></div>
            <div class="gauge__face">
              <span class="gauge__value">{{ totalLabel }}</span>
              <span class="gauge__unit">материалов</span>
            </div>
          </div>
          <div class="gauge__sections" aria-hidden="true">
            <span v-for="c in sectionCards" :key="c.id" class="gauge__pip" :style="{ background: 'var(--ds-accent)' }"></span>
          </div>
        </div>
      </div>
    </section>

    <!-- ===== ГЛАВНЫЙ МАТЕРИАЛ ===== -->
    <section v-if="leadArticle" class="leadbar">
      <div class="wrap">
        <NuxtLink :to="`/article/${leadArticle.slug}`" class="leadbar__link">
          <span class="leadbar__tag">{{ leadArticle.categoryLabel || 'Материал' }}</span>
          <span class="leadbar__title">{{ leadArticle.title }}</span>
          <span class="leadbar__arrow" aria-hidden="true">→</span>
        </NuxtLink>
      </div>
    </section>

    <!-- ===== НОВОСТИ ===== -->
    <section v-if="newsCount" class="block" aria-label="Новости">
      <div class="wrap">
        <div class="block__head">
          <h2 class="block__title">Лента новостей</h2>
          <NuxtLink class="block__more" to="/news">Все новости →</NuxtLink>
        </div>
        <ol class="newslist">
          <li v-for="item in newsArticles.slice(0, 5)" :key="item.slug" class="newslist__item">
            <NuxtLink :to="`/article/${item.slug}`" class="newslist__link">
              <span class="newslist__date mono">{{ fmtDate(item.datePublished) }}</span>
              <span class="newslist__title">{{ item.title }}</span>
              <span v-if="item.excerpt" class="newslist__excerpt">{{ item.excerpt }}</span>
            </NuxtLink>
          </li>
        </ol>
      </div>
    </section>

    <!-- ===== РАЗДЕЛЫ ===== -->
    <section v-if="sectionCards.length" class="block" aria-label="Разделы">
      <div class="wrap">
        <div class="block__head">
          <h2 class="block__title">Разделы журнала</h2>
          <NuxtLink class="block__more" to="/catalog">Каталог статей →</NuxtLink>
        </div>
        <div class="secgrid">
          <NuxtLink
            v-for="c in sectionCards"
            :key="c.id"
            :to="`/category/${c.id}`"
            class="seccard"
          >
            <span class="seccard__count mono">{{ String(c.count).padStart(2, '0') }}</span>
            <span class="seccard__label">{{ c.label }}</span>
            <span v-if="c.description" class="seccard__desc">{{ c.description }}</span>
            <span class="seccard__go" aria-hidden="true">→</span>
          </NuxtLink>
        </div>
      </div>
    </section>

    <!-- ===== СВЕЖИЕ МАТЕРИАЛЫ ===== -->
    <section v-if="freshArticles.length" class="block" aria-label="Свежие материалы">
      <div class="wrap">
        <div class="block__head">
          <h2 class="block__title">Свежие материалы</h2>
          <NuxtLink class="block__more" to="/catalog">Все статьи →</NuxtLink>
        </div>
        <div class="feed">
          <NuxtLink v-for="a in freshArticles" :key="a.slug" :to="`/article/${a.slug}`" class="feed__item">
            <span class="feed__cat">{{ a.categoryLabel || 'Материал' }}</span>
            <span class="feed__title">{{ a.title }}</span>
            <span class="feed__meta mono">{{ fmtDate(a.datePublished) }}</span>
          </NuxtLink>
        </div>
      </div>
    </section>

    <!-- ===== РЕДАКЦИОННЫЙ БЛОК ===== -->
    <section v-if="site?.featureText || site?.featureTitle || site?.noteText" class="block" aria-label="О редакции">
      <div class="wrap editorial">
        <div v-if="site?.featureTitle || site?.featureText" class="editorial__panel">
          <h2 class="editorial__title">{{ site?.featureTitle || 'Редакционный принцип' }}</h2>
          <p class="editorial__text">{{ site?.featureText }}</p>
        </div>
        <div v-if="site?.noteText" class="editorial__note">
          <span class="editorial__note-label mono">Правило редакции</span>
          <p>{{ site?.noteText }}</p>
        </div>
      </div>
    </section>

    <!-- ===== SAPE: блок бэклинков (только для сайтов из реестра SAPE_HOSTS) ===== -->
    <SapeBlock :site="site" position="avto-home-bottom" />
  </div>
</template>

<style scoped>
.avto-home {
  --panel: #ffffff;
  --ink-soft: var(--ds-muted);
}
body.dark .avto-home,
.avto-site.dark .avto-home {
  --panel: #191c23;
}

.wrap {
  max-width: 1240px;
  margin: 0 auto;
  padding: 0 24px;
}

.mono {
  font-family: "DM Mono", monospace;
  letter-spacing: 0.06em;
}

/* ===== Cockpit ===== */
.cockpit {
  border-bottom: 1px solid var(--ds-line);
  background:
    radial-gradient(1200px 420px at 85% -10%, var(--ds-accent-soft), transparent 60%),
    var(--ds-bg);
}
.cockpit__inner {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(260px, 0.8fr);
  align-items: center;
  gap: 48px;
  max-width: 1240px;
  margin: 0 auto;
  padding: 64px 24px 56px;
}
.cockpit__kicker {
  margin: 0 0 18px;
  color: var(--ds-accent);
  font-family: "DM Mono", monospace;
  font-size: 11px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}
.cockpit__title {
  margin: 0 0 18px;
  max-width: 18ch;
  color: var(--ds-ink);
  font-family: "Manrope", Arial, sans-serif;
  font-size: clamp(34px, 5vw, 58px);
  font-weight: 700;
  line-height: 1.04;
  letter-spacing: -0.02em;
}
.cockpit__text {
  margin: 0 0 30px;
  max-width: 56ch;
  color: var(--ink-soft);
  font-size: 16px;
  line-height: 1.65;
}
.cockpit__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.btn {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 13px 22px;
  border: 1px solid var(--ds-accent);
  border-radius: 6px;
  font-family: "DM Sans", Arial, sans-serif;
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}
.btn--solid {
  background: var(--ds-accent);
  color: #fff;
}
.btn--ghost {
  background: transparent;
  color: var(--ds-accent);
}
.btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 8px 22px rgba(15, 118, 110, 0.18);
}
.btn:focus-visible {
  outline: 2px solid var(--ds-accent);
  outline-offset: 3px;
}
.btn__count {
  padding: 2px 7px;
  border-radius: 4px;
  background: var(--ds-accent-soft);
  color: var(--ds-accent);
  font-family: "DM Mono", monospace;
  font-size: 11px;
}

/* Спидометр */
.gauge {
  display: grid;
  justify-items: center;
  gap: 14px;
}
.gauge__ring {
  position: relative;
  display: grid;
  place-items: center;
  width: min(260px, 62vw);
  aspect-ratio: 1;
  border-radius: 50%;
  background:
    conic-gradient(
      from 220deg,
      var(--ds-accent) 0deg 140deg,
      color-mix(in srgb, var(--ds-accent) 25%, transparent) 140deg 320deg,
      transparent 320deg 360deg
    );
  box-shadow: var(--ds-shadow-lg, 0 24px 60px rgba(15, 23, 42, 0.12));
}
.gauge__ticks {
  position: absolute;
  inset: 9px;
  border-radius: 50%;
  background: repeating-conic-gradient(
    from 220deg,
    rgba(15, 23, 42, 0.35) 0deg 1.4deg,
    transparent 1.4deg 12deg
  );
  -webkit-mask: radial-gradient(circle, transparent 62%, #000 63%);
  mask: radial-gradient(circle, transparent 62%, #000 63%);
}
body.dark .gauge__ticks {
  background: repeating-conic-gradient(
    from 220deg,
    rgba(232, 234, 240, 0.4) 0deg 1.4deg,
    transparent 1.4deg 12deg
  );
}
.gauge__face {
  position: relative;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 4px;
  width: 72%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--panel);
  border: 1px solid var(--ds-line);
}
.gauge__value {
  color: var(--ds-ink);
  font-family: "Manrope", Arial, sans-serif;
  font-size: clamp(40px, 6vw, 56px);
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.02em;
}
.gauge__unit {
  color: var(--ink-soft);
  font-family: "DM Mono", monospace;
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
.gauge__sections {
  display: flex;
  gap: 7px;
}
.gauge__pip {
  width: 8px;
  height: 8px;
  border-radius: 2px;
  opacity: 0.85;
}

/* ===== Лента-лид ===== */
.leadbar {
  border-bottom: 1px solid var(--ds-line);
  background: var(--ds-paper);
}
.leadbar__link {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 18px;
  padding: 18px 0;
  text-decoration: none;
}
.leadbar__tag {
  padding: 5px 10px;
  border: 1px solid var(--ds-accent);
  border-radius: 4px;
  color: var(--ds-accent);
  font-family: "DM Mono", monospace;
  font-size: 10px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  white-space: nowrap;
}
.leadbar__title {
  color: var(--ds-ink);
  font-family: "Manrope", Arial, sans-serif;
  font-size: clamp(17px, 2.4vw, 23px);
  font-weight: 700;
  line-height: 1.3;
}
.leadbar__link:hover .leadbar__title {
  color: var(--ds-accent);
}
.leadbar__arrow {
  color: var(--ds-accent);
  font-size: 20px;
}

/* ===== Блоки ===== */
.block {
  padding: 52px 0;
  border-bottom: 1px solid var(--ds-line);
}
.block__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 26px;
}
.block__title {
  margin: 0;
  color: var(--ds-ink);
  font-family: "Manrope", Arial, sans-serif;
  font-size: clamp(22px, 3vw, 30px);
  font-weight: 700;
  letter-spacing: -0.01em;
}
.block__more {
  color: var(--ds-accent);
  font-family: "DM Mono", monospace;
  font-size: 12px;
  letter-spacing: 0.06em;
  text-decoration: none;
  white-space: nowrap;
}
.block__more:hover {
  text-decoration: underline;
}

/* Новости */
.newslist {
  display: grid;
  gap: 0;
  margin: 0;
  padding: 0;
  list-style: none;
  border: 1px solid var(--ds-line);
  border-radius: 8px;
  overflow: hidden;
  background: var(--panel);
}
.newslist__item + .newslist__item {
  border-top: 1px solid var(--ds-line);
}
.newslist__link {
  display: grid;
  grid-template-columns: 150px minmax(0, 1fr);
  grid-template-areas: "date title" "date excerpt";
  gap: 4px 22px;
  padding: 16px 20px;
  text-decoration: none;
}
.newslist__link:hover {
  background: var(--ds-accent-soft);
}
.newslist__date {
  grid-area: date;
  align-self: start;
  padding-top: 3px;
  color: var(--ink-soft);
  font-size: 11px;
}
.newslist__title {
  grid-area: title;
  color: var(--ds-ink);
  font-weight: 600;
  font-size: 15.5px;
  line-height: 1.4;
}
.newslist__link:hover .newslist__title {
  color: var(--ds-accent);
}
.newslist__excerpt {
  grid-area: excerpt;
  color: var(--ink-soft);
  font-size: 13px;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Разделы */
.secgrid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 14px;
}
.seccard {
  position: relative;
  display: grid;
  gap: 8px;
  align-content: start;
  padding: 22px 20px 26px;
  border: 1px solid var(--ds-line);
  border-radius: 8px;
  background: var(--panel);
  text-decoration: none;
  transition: border-color 0.15s ease, transform 0.15s ease;
}
.seccard:hover {
  border-color: var(--ds-accent);
  transform: translateY(-2px);
}
.seccard:focus-visible {
  outline: 2px solid var(--ds-accent);
  outline-offset: 2px;
}
.seccard__count {
  color: var(--ds-accent);
  font-size: 12px;
}
.seccard__label {
  color: var(--ds-ink);
  font-family: "Manrope", Arial, sans-serif;
  font-size: 17px;
  font-weight: 700;
  line-height: 1.25;
}
.seccard__desc {
  color: var(--ink-soft);
  font-size: 12.5px;
  line-height: 1.5;
}
.seccard__go {
  position: absolute;
  right: 18px;
  bottom: 14px;
  color: var(--ds-accent);
  opacity: 0;
  transition: opacity 0.15s ease, transform 0.15s ease;
  transform: translateX(-6px);
}
.seccard:hover .seccard__go {
  opacity: 1;
  transform: translateX(0);
}

/* Лента материалов */
.feed {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}
.feed__item {
  display: grid;
  gap: 8px;
  align-content: start;
  padding: 20px;
  border: 1px solid var(--ds-line);
  border-radius: 8px;
  background: var(--panel);
  text-decoration: none;
  transition: border-color 0.15s ease;
}
.feed__item:hover {
  border-color: var(--ds-accent);
}
.feed__cat {
  color: var(--ds-accent);
  font-family: "DM Mono", monospace;
  font-size: 10px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}
.feed__title {
  color: var(--ds-ink);
  font-weight: 600;
  font-size: 14.5px;
  line-height: 1.42;
}
.feed__item:hover .feed__title {
  color: var(--ds-accent);
}
.feed__meta {
  color: var(--ink-soft);
  font-size: 10.5px;
}

/* Редакционный блок */
.editorial {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  gap: 24px;
  align-items: stretch;
}
.editorial__panel {
  padding: 30px 32px;
  border: 1px solid var(--ds-line);
  border-left: 4px solid var(--ds-accent);
  border-radius: 8px;
  background: var(--panel);
}
.editorial__title {
  margin: 0 0 10px;
  color: var(--ds-ink);
  font-family: "Manrope", Arial, sans-serif;
  font-size: 21px;
  font-weight: 700;
}
.editorial__text {
  margin: 0;
  color: var(--ink-soft);
  font-size: 14.5px;
  line-height: 1.65;
}
.editorial__note {
  padding: 30px 32px;
  border: 1px dashed var(--ds-line);
  border-radius: 8px;
  background: transparent;
}
.editorial__note-label {
  display: block;
  margin-bottom: 10px;
  color: var(--ds-accent);
  font-size: 10px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
.editorial__note p {
  margin: 0;
  color: var(--ink-soft);
  font-size: 13.5px;
  line-height: 1.6;
}

/* ===== Адаптив ===== */
@media (max-width: 980px) {
  .cockpit__inner {
    grid-template-columns: 1fr;
    gap: 36px;
    padding: 44px 20px 40px;
  }
  .gauge {
    justify-items: start;
  }
  .feed {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .editorial {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 640px) {
  .wrap {
    padding: 0 16px;
  }
  .block {
    padding: 38px 0;
  }
  .feed {
    grid-template-columns: 1fr;
  }
  .newslist__link {
    grid-template-columns: 1fr;
    grid-template-areas: "date" "title" "excerpt";
    gap: 6px;
  }
  .leadbar__link {
    grid-template-columns: minmax(0, 1fr) auto;
  }
  .leadbar__tag {
    grid-column: 1 / -1;
    justify-self: start;
  }
}
</style>
<template>
  <div class="travel-home">
    <!-- Лид-направление: крупный показ, асимметричная сетка -->
    <section class="showcase">
      <div class="showcase__grid">
        <div class="showcase__text">
          <p class="kicker">Маршруты и направления</p>
          <h1 class="showcase__title">{{ leadTitle }}</h1>
          <p class="showcase__excerpt" v-if="lead.excerpt">{{ lead.excerpt }}</p>
          <div class="showcase__meta">
            <span class="meta-num">{{ formatArticleDate(lead.datePublished) }}</span>
            <NuxtLink v-if="lead" class="btn-cta" :to="articleLink(lead.slug)">
              Смотреть маршрут
            </NuxtLink>
          </div>
        </div>
        <div class="showcase__image">
          <div
            class="img-frame"
            :style="lead.image ? { backgroundImage: `url(${lead.image})` } : null"
            role="img"
            :aria-label="lead.imageAlt || leadTitle"
          >
            <svg class="contour" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">
              <path d="M-20,240 C80,200 160,260 260,220 C340,190 380,230 420,200" />
              <path d="M-20,180 C60,150 180,200 280,160 C350,135 400,170 420,150" />
              <path d="M-20,120 C90,90 170,140 270,105 C350,80 390,110 420,95" />
              <path d="M-20,60 C70,40 190,80 290,50 C360,30 400,55 420,45" />
            </svg>
          </div>
        </div>
      </div>
    </section>

    <!-- Лента направлений -->
    <section class="feed" v-if="articles.length">
      <div class="section-head">
        <h2>Свежие маршруты</h2>
        <span class="section-head__count">{{ articles.length }} материалов</span>
      </div>

      <div class="feed__grid">
        <article
          v-for="(a, i) in articles"
          :key="a.slug"
          class="feed-item"
          :class="{ 'feed-item--lead': i === 0 }"
        >
          <NuxtLink :to="articleLink(a.slug)" class="feed-item__link">
            <div
              class="feed-item__thumb"
              :style="a.image ? { backgroundImage: `url(${a.image})` } : null"
            ></div>
            <div class="feed-item__body">
              <p class="feed-item__cat" v-if="a.categoryLabel">{{ a.categoryLabel }}</p>
              <h3 class="feed-item__title">{{ a.title }}</h3>
              <p class="feed-item__excerpt" v-if="a.excerpt">{{ a.excerpt }}</p>
              <time class="feed-item__date" :datetime="a.datePublished">{{ formatArticleDate(a.datePublished) }}</time>
            </div>
          </NuxtLink>
          <SapeBlock v-if="i === 1" :site="site" position="travel-home-after-second-card" />
        </article>
      </div>

      <p v-if="!articles.length" class="empty">Материалы пока готовятся. Загляните позже.</p>
    </section>

    <!-- Таймлайн маршрута: подпись сайта -->
    <section class="route" v-if="steps.length">
      <div class="section-head">
        <h2>Как строится маршрут</h2>
      </div>
      <ol class="route__timeline">
        <li v-for="(s, i) in steps" :key="i" class="route__step">
          <span class="route__num">{{ String(i + 1).padStart(2, '0') }}</span>
          <div class="route__content">
            <h3 class="route__title">{{ s.title || s.label || '' }}</h3>
            <p class="route__text" v-if="s.text || s.description">{{ s.text || s.description }}</p>
          </div>
        </li>
      </ol>
    </section>

    <!-- Категории направлений -->
    <section class="cats" v-if="categories.length">
      <div class="section-head">
        <h2>Направления по темам</h2>
      </div>
      <ul class="cats__list">
        <li v-for="c in categories" :key="c.id">
          <NuxtLink :to="`/category/${c.id}`" class="cats__link">{{ c.label }}</NuxtLink>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useNuxtApp } from '#app'
import SapeBlock from '@/components/SapeBlock.vue'
import { formatArticleDate } from '@/composables/article-date'

const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)

const translations = computed(() => site.value?.articleTranslations || {})

const articles = computed(() => {
  const t = translations.value
  const slugs = site.value?.featuredArticles?.length
    ? site.value.featuredArticles
    : Object.keys(t)
  return slugs
    .map((slug) => ({ slug, ...(t[slug] || {}) }))
    .filter((a) => a.title)
})

const lead = computed(() => articles.value[0] || { slug: '', title: '' })

const leadTitle = computed(
  () => lead.value.title || site.value?.heroTitle || 'Куда поехать в ближайший отпуск'
)

const steps = computed(() => site.value?.howSteps || [])

const categories = computed(() => site.value?.categories || [])

function articleLink(slug) {
  return `/article/${slug}`
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,700;1,500&family=Manrope:wght@400;500;700&display=swap');

.travel-home {
  --canvas: oklch(0.975 0.008 85);
  --surface: oklch(0.945 0.014 92);
  --ink: oklch(0.24 0.02 205);
  --ink-soft: oklch(0.42 0.02 205);
  --hairline: oklch(0.82 0.015 120);
  --teal-deep: oklch(0.42 0.07 190);
  --teal-mist: oklch(0.88 0.03 185);
  --coral: oklch(0.62 0.16 35);
  --serif: 'Playfair Display', Georgia, 'Times New Roman', serif;
  --sans: 'Manrope', 'Segoe UI', system-ui, sans-serif;
  --mono: ui-monospace, 'Cascadia Mono', Consolas, monospace;

  background-color: var(--canvas);
  color: var(--ink);
  font-family: var(--sans);
  font-size: 16px;
  line-height: 1.55;
}

.travel-home :global(*) { box-sizing: border-box; }

.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  max-width: 1120px;
  margin: 0 auto;
  padding: 0 24px;
}
.section-head h2 {
  font-family: var(--serif);
  font-size: clamp(1.5rem, 3vw, 2.1rem);
  letter-spacing: -0.025em;
  margin: 0;
}
.section-head__count {
  font-family: var(--mono);
  font-size: 0.8125rem;
  color: var(--ink-soft);
  font-variant-numeric: tabular-nums;
}

/* --- Лид --- */
.showcase {
  max-width: 1120px;
  margin: 0 auto;
  padding: 48px 24px 40px;
}
.showcase__grid {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
  gap: 40px;
  align-items: end;
}
.kicker {
  font-family: var(--mono);
  font-size: 0.8125rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--teal-deep);
  margin: 0 0 16px;
}
.showcase__title {
  font-family: var(--serif);
  font-weight: 700;
  font-size: clamp(2rem, 5.5vw, 3.6rem);
  line-height: 1.05;
  letter-spacing: -0.03em;
  margin: 0 0 16px;
  text-wrap: balance;
}
.showcase__excerpt {
  color: var(--ink-soft);
  max-width: 46ch;
  margin: 0 0 24px;
}
.showcase__meta {
  display: flex;
  align-items: center;
  gap: 24px;
  flex-wrap: wrap;
}
.meta-num {
  font-family: var(--mono);
  font-size: 0.875rem;
  color: var(--ink-soft);
  font-variant-numeric: tabular-nums;
}
.btn-cta {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 8px 24px;
  background-color: var(--coral);
  color: oklch(0.99 0.005 60);
  font-weight: 700;
  font-size: 0.9375rem;
  text-decoration: none;
  border: 1px solid var(--coral);
  transition: background-color 180ms cubic-bezier(0.2, 0, 0, 1),
    border-color 180ms cubic-bezier(0.2, 0, 0, 1), transform 180ms cubic-bezier(0.2, 0, 0, 1);
}
.btn-cta:hover { transform: translateY(-2px); background-color: oklch(0.56 0.16 35); border-color: oklch(0.56 0.16 35); }
.btn-cta:focus-visible { outline: 2px solid var(--teal-deep); outline-offset: 3px; }

.img-frame {
  position: relative;
  aspect-ratio: 4 / 5;
  background-color: var(--teal-mist);
  background-size: cover;
  background-position: center;
  border: 1px solid var(--hairline);
}
.contour {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.contour path {
  fill: none;
  stroke: oklch(0.98 0.008 85 / 0.55);
  stroke-width: 1.5;
}

/* --- Лента --- */
.feed {
  padding: 48px 0 56px;
  background-color: var(--surface);
  border-top: 1px solid var(--hairline);
  border-bottom: 1px solid var(--hairline);
}
.feed__grid {
  max-width: 1120px;
  margin: 32px auto 0;
  padding: 0 24px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 32px 40px;
}
.feed-item--lead { grid-column: 1 / -1; }
.feed-item__link {
  display: grid;
  grid-template-columns: 200px minmax(0, 1fr);
  gap: 20px;
  text-decoration: none;
  color: inherit;
  min-height: 44px;
  transition: opacity 180ms cubic-bezier(0.2, 0, 0, 1);
}
.feed-item--lead .feed-item__link { grid-template-columns: 280px minmax(0, 1fr); }
.feed-item__thumb {
  aspect-ratio: 3 / 2;
  background-color: var(--teal-mist);
  background-size: cover;
  background-position: center;
  border: 1px solid var(--hairline);
}
.feed-item__link:hover { opacity: 0.72; }
.feed-item__link:focus-visible { outline: 2px solid var(--coral); outline-offset: 4px; }
.feed-item__cat {
  font-family: var(--mono);
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: var(--teal-deep);
  margin: 0 0 8px;
}
.feed-item__title {
  font-family: var(--serif);
  font-size: clamp(1.15rem, 2vw, 1.5rem);
  letter-spacing: -0.02em;
  margin: 0 0 8px;
  line-height: 1.2;
}
.feed-item__excerpt {
  color: var(--ink-soft);
  font-size: 0.9375rem;
  margin: 0 0 12px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.feed-item__date {
  font-family: var(--mono);
  font-size: 0.8125rem;
  color: var(--ink-soft);
  font-variant-numeric: tabular-nums;
}

/* --- Таймлайн маршрута --- */
.route { padding: 56px 0; }
.route__timeline {
  list-style: none;
  max-width: 720px;
  margin: 32px auto 0;
  padding: 0 24px;
}
.route__step {
  display: grid;
  grid-template-columns: 56px minmax(0, 1fr);
  gap: 20px;
  padding: 20px 0;
  border-bottom: 1px solid var(--hairline);
  position: relative;
}
.route__step:last-child { border-bottom: none; }
.route__num {
  font-family: var(--mono);
  font-size: 1rem;
  color: var(--teal-deep);
  font-variant-numeric: tabular-nums;
  border-top: 2px solid var(--teal-deep);
  padding-top: 8px;
  height: fit-content;
}
.route__title {
  font-family: var(--serif);
  font-size: 1.25rem;
  letter-spacing: -0.02em;
  margin: 0 0 8px;
}
.route__text {
  color: var(--ink-soft);
  margin: 0;
  font-size: 0.9375rem;
}

/* --- Категории --- */
.cats {
  padding: 48px 0 72px;
  background-color: var(--teal-mist);
  border-top: 1px solid var(--hairline);
}
.cats__list {
  list-style: none;
  max-width: 1120px;
  margin: 24px auto 0;
  padding: 0 24px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.cats__link {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 8px 20px;
  border: 1px solid var(--teal-deep);
  color: var(--teal-deep);
  font-weight: 500;
  font-size: 0.9375rem;
  text-decoration: none;
  background-color: oklch(0.96 0.008 185);
  transition: background-color 180ms cubic-bezier(0.2, 0, 0, 1),
    color 180ms cubic-bezier(0.2, 0, 0, 1);
}
.cats__link:hover { background-color: var(--teal-deep); color: oklch(0.97 0.008 85); }
.cats__link:focus-visible { outline: 2px solid var(--coral); outline-offset: 3px; }

.empty {
  max-width: 1120px;
  margin: 32px auto 0;
  padding: 0 24px;
  color: var(--ink-soft);
}

/* --- Мобильная адаптация --- */
@media (max-width: 860px) {
  .showcase__grid { grid-template-columns: 1fr; gap: 24px; }
  .img-frame { aspect-ratio: 16 / 10; }
  .feed__grid { grid-template-columns: 1fr; }
  .feed-item--lead .feed-item__link { grid-template-columns: 200px minmax(0, 1fr); }
}
@media (max-width: 520px) {
  .showcase, .section-head, .feed__grid, .route__timeline, .cats__list { padding-left: 16px; padding-right: 16px; }
  .feed-item__link,
  .feed-item--lead .feed-item__link { grid-template-columns: 1fr; }
  .feed-item__thumb { aspect-ratio: 16 / 9; }
  .route__step { grid-template-columns: 40px minmax(0, 1fr); gap: 12px; }
}
</style>
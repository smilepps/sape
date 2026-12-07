<template>
  <div class="sec-page">
    <!-- Top alert bar -->
    <div class="alert-bar">
      <span class="alert-dot" aria-hidden="true"></span>
      <span class="alert-label">СТАТУС: МОНИТОРИНГ АКТИВЕН</span>
      <span class="alert-text">{{ site?.tagline || 'Данные под контролем. Угрозы на радаре.' }}</span>
    </div>

    <header class="page-header">
      <div class="wrap header-grid">
        <div class="header-main">
          <p class="mono-kicker">{{ site?.topic || 'tech-security' }} // журнал безопасности</p>
          <h1 class="hero-title">{{ site?.heroTitle || 'Технологическая безопасность без мифов' }}</h1>
          <p class="hero-text">{{ site?.heroText || 'Разборы утечек, настройка защиты и реальные сценарии атак — языком инженера, а не маркетолога.' }}</p>
          <NuxtLink v-if="site?.heroButton?.label || site?.heroButton" :to="site?.heroButton?.to || '/articles'" class="hero-cta">
            {{ site?.heroButton?.label || 'Читать материалы' }}
          </NuxtLink>
        </div>
        <aside class="header-side" aria-label="Сводка журнала">
          <div class="stat-row">
            <span class="stat-num">{{ feed.length }}</span>
            <span class="stat-cap">материалов в ленте</span>
          </div>
          <div class="stat-row">
            <span class="stat-num">{{ (site?.categories || []).length }}</span>
            <span class="stat-cap">разделов рубрики</span>
          </div>
          <p class="side-note mono">SHAPE: OKLCH / NAVY-900 / SIGNAL-GREEN</p>
        </aside>
      </div>
    </header>

    <!-- Category navigation -->
    <nav v-if="(site?.categories || []).length" class="cat-nav" aria-label="Категории">
      <div class="wrap cat-nav-inner">
        <NuxtLink
          v-for="cat in site.categories"
          :key="cat.id"
          :to="`/category/${cat.id}`"
          class="cat-chip mono"
        >{{ cat.label }}</NuxtLink>
      </div>
    </nav>

    <!-- Feed -->
    <section class="feed-section">
      <div class="wrap feed-grid">
        <div class="feed-main">
          <h2 class="section-head">
            Сводка <span class="mono accent-num">{{ feed.length.toString().padStart(2, '0') }}</span> публикаций
          </h2>

          <article v-if="lead" class="lead-article">
            <p class="article-meta mono">
              <span class="badge badge-alert">ГЛАВНОЕ</span>
              <span v-if="lead.categoryLabel">{{ lead.categoryLabel }}</span>
              <time v-if="lead.datePublished" :datetime="lead.datePublished">{{ formatDate(lead.datePublished) }}</time>
            </p>
            <h3 class="lead-title">
              <NuxtLink :to="`/article/${lead.slug}`">{{ lead.title }}</NuxtLink>
            </h3>
            <p v-if="lead.excerpt" class="lead-excerpt">{{ lead.excerpt }}</p>
          </article>

          <!-- Ad inline between lead and feed -->
          <SapeBlock :site="site" position="tech-home-after-lead" class="ad-inline" />

          <ul v-if="rest.length" class="feed-list">
            <li v-for="item in rest" :key="item.slug" class="feed-item">
              <NuxtLink :to="`/article/${item.slug}`" class="feed-link">
                <span class="feed-date mono">{{ item.datePublished ? formatDate(item.datePublished) : '----' }}</span>
                <span class="feed-title">{{ item.title }}</span>
                <span v-if="item.categoryLabel" class="feed-cat mono">{{ item.categoryLabel }}</span>
              </NuxtLink>
            </li>
          </ul>
          <p v-else class="empty-line mono">Новых публикаций пока нет — материалы готовятся.</p>
        </div>

        <!-- Sidebar -->
        <aside class="feed-side">
          <SapeBlock :site="site" position="tech-home-sidebar" class="ad-side" />

          <div v-if="(site?.groups || []).length" class="side-block">
            <h4 class="side-head">Направления</h4>
            <ul class="side-list">
              <li v-for="g in site.groups" :key="g.id">
                <NuxtLink :to="`/group/${g.id}`" class="side-link">
                  <span class="side-icon mono">{{ g.icon || '//' }}</span>
                  <span class="side-link-text">{{ g.label }}</span>
                </NuxtLink>
              </li>
            </ul>
          </div>

          <div v-if="(site?.checklist || []).length" class="side-block">
            <h4 class="side-head">Чек-лист защиты</h4>
            <ul class="check-list">
              <li v-for="(step, i) in site.checklist" :key="i" class="check-item">
                <span class="check-mark" aria-hidden="true">[+]</span>
                <span>{{ typeof step === 'string' ? step : step.label || step.text }}</span>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </section>

    <!-- FAQ -->
    <section v-if="faq.length" class="faq-section">
      <div class="wrap">
        <h2 class="section-head">Частые вопросы</h2>
        <dl class="faq-list">
          <div v-for="(item, i) in faq" :key="i" class="faq-item">
            <dt class="faq-q">{{ item.q }}</dt>
            <dd class="faq-a">{{ item.a }}</dd>
          </div>
        </dl>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useNuxtApp } from '#app'
import SapeBlock from '@/components/SapeBlock.vue'

const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)

const feed = computed(() => {
  const tr = site.value?.articleTranslations || {}
  const slugs = Array.isArray(site.value?.featuredArticles) && site.value.featuredArticles.length
    ? site.value.featuredArticles
    : Object.keys(tr)
  return slugs
    .map((slug) => ({ slug, ...(tr[slug] || {}) }))
    .filter((a) => a.title)
})

const lead = computed(() => feed.value[0] || null)
const rest = computed(() => feed.value.slice(1))

const faq = computed(() => {
  const raw = site.value?.homeFaq || []
  return raw
    .map((item) => ({
      q: item.q || item.question || '',
      a: item.a || item.answer || ''
    }))
    .filter((item) => item.q && item.a)
})

function formatDate(value) {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const yy = String(d.getFullYear())
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yy}.${mm}.${dd}`
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Oswald:wght@400;500;600&display=swap');

.sec-page {
  --canvas: oklch(0.97 0.006 235);
  --surface: oklch(0.945 0.01 235);
  --ink: oklch(0.22 0.035 255);
  --ink-soft: oklch(0.42 0.025 250);
  --navy: oklch(0.28 0.07 258);
  --navy-deep: oklch(0.2 0.06 260);
  --line: oklch(0.85 0.015 240);
  --accent: oklch(0.55 0.16 155); /* signal green */
  --accent-dim: oklch(0.9 0.05 155);
  --alert: oklch(0.55 0.2 25); /* signal red */
  --font-head: 'Oswald', 'Arial Narrow', sans-serif;
  --font-body: Georgia, 'Times New Roman', serif;
  --font-mono: 'IBM Plex Mono', Consolas, 'Courier New', monospace;

  background-color: var(--canvas);
  color: var(--ink);
  font-family: var(--font-body);
  /* subtle radar/circuit motif */
  background-image:
    radial-gradient(circle at 85% 8%, transparent 0, transparent 14%, oklch(0.93 0.02 240 / 0.5) 14%, transparent 15%),
    radial-gradient(circle at 85% 8%, transparent 0, transparent 24%, oklch(0.93 0.02 240 / 0.4) 24%, transparent 25%),
    linear-gradient(oklch(0.93 0.015 240 / 0.6) 1px, transparent 1px),
    linear-gradient(90deg, oklch(0.93 0.015 240 / 0.6) 1px, transparent 1px);
  background-size: 100% 100%, 100% 100%, 48px 48px, 48px 48px;
}

.wrap { max-width: 1080px; margin: 0 auto; padding: 0 16px; }
.mono { font-family: var(--font-mono); font-variant-numeric: tabular-nums; }

/* ---- alert bar ---- */
.alert-bar {
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
  background-color: var(--navy-deep);
  color: oklch(0.88 0.02 235);
  padding: 8px 16px;
  font-size: 13px;
}
.alert-dot {
  width: 8px; height: 8px; border-radius: 50%;
  background-color: var(--accent);
  animation: pulse 2000ms cubic-bezier(0.2, 0, 0, 1) infinite;
}
@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
.alert-label { font-family: var(--font-mono); letter-spacing: 0.04em; font-size: 12px; }
.alert-text { color: oklch(0.75 0.02 235); }

/* ---- header ---- */
.page-header { padding: 48px 0 40px; }
.header-grid { display: grid; grid-template-columns: 1fr 220px; gap: 48px; align-items: start; }
.mono-kicker {
  font-family: var(--font-mono); font-size: 12px; letter-spacing: 0.06em;
  color: var(--ink-soft); margin: 0 0 16px; text-transform: lowercase;
}
.hero-title {
  font-family: var(--font-head); font-weight: 600;
  font-size: clamp(30px, 5vw, 46px);
  letter-spacing: -0.02em; line-height: 1.08;
  color: var(--navy); margin: 0 0 16px; text-transform: none;
}
.hero-text { font-size: clamp(16px, 2vw, 18px); line-height: 1.6; color: var(--ink-soft); margin: 0 0 24px; max-width: 52ch; }
.hero-cta {
  display: inline-flex; align-items: center; min-height: 44px; padding: 0 24px;
  background-color: var(--accent); color: oklch(0.99 0.01 155);
  font-family: var(--font-mono); font-size: 14px; text-decoration: none;
  border: 1px solid var(--accent);
  transition: background-color 180ms cubic-bezier(0.2, 0, 0, 1), border-color 180ms cubic-bezier(0.2, 0, 0, 1), transform 180ms cubic-bezier(0.2, 0, 0, 1);
}
.hero-cta:hover { background-color: oklch(0.48 0.16 155); border-color: oklch(0.48 0.16 155); }
.hero-cta:focus-visible { outline: 2px solid var(--navy); outline-offset: 2px; }

.header-side {
  border-left: 1px solid var(--line); padding-left: 24px;
  display: flex; flex-direction: column; gap: 16px; padding-top: 8px;
}
.stat-row { display: flex; flex-direction: column; gap: 2px; }
.stat-num { font-family: var(--font-mono); font-variant-numeric: tabular-nums; font-size: 28px; color: var(--navy); }
.stat-cap { font-size: 13px; color: var(--ink-soft); }
.side-note { font-size: 11px; color: var(--ink-soft); margin: 8px 0 0; letter-spacing: 0.02em; }

/* ---- category nav ---- */
.cat-nav { border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); background-color: var(--surface); }
.cat-nav-inner { display: flex; gap: 8px; overflow-x: auto; padding-top: 8px; padding-bottom: 8px; }
.cat-chip {
  flex: 0 0 auto; display: inline-flex; align-items: center; min-height: 44px; padding: 0 16px;
  font-size: 13px; text-decoration: none; color: var(--ink);
  border: 1px solid var(--line); background-color: var(--canvas);
  transition: background-color 150ms cubic-bezier(0.2, 0, 0, 1), border-color 150ms cubic-bezier(0.2, 0, 0, 1);
}
.cat-chip:hover { background-color: var(--accent-dim); border-color: var(--accent); }
.cat-chip:focus-visible { outline: 2px solid var(--navy); outline-offset: 2px; }

/* ---- feed ---- */
.feed-section { padding: 48px 0; }
.feed-grid { display: grid; grid-template-columns: 1fr 300px; gap: 48px; align-items: start; }
.section-head {
  font-family: var(--font-head); font-weight: 500; font-size: clamp(22px, 3vw, 28px);
  letter-spacing: -0.015em; color: var(--navy); margin: 0 0 24px;
}
.accent-num { color: var(--accent); font-size: 0.8em; }

.lead-article { padding-bottom: 32px; border-bottom: 1px solid var(--line); margin-bottom: 24px; }
.article-meta { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; font-size: 12px; color: var(--ink-soft); margin: 0 0 12px; }
.badge { padding: 2px 8px; font-size: 11px; letter-spacing: 0.05em; border: 1px solid; }
.badge-alert { color: var(--alert); border-color: var(--alert); background-color: oklch(0.95 0.03 25); }
.lead-title { margin: 0 0 12px; font-family: var(--font-head); font-weight: 500; font-size: clamp(24px, 3.4vw, 32px); letter-spacing: -0.02em; line-height: 1.15; }
.lead-title a { color: var(--ink); text-decoration: none; border-bottom: 1px solid transparent; transition: border-color 180ms cubic-bezier(0.2, 0, 0, 1); }
.lead-title a:hover { border-color: var(--accent); }
.lead-title a:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.lead-excerpt { margin: 0; color: var(--ink-soft); line-height: 1.65; max-width: 60ch; }

.ad-inline { display: block; margin-bottom: 32px; }

.feed-list { list-style: none; margin: 0; padding: 0; }
.feed-item { border-bottom: 1px solid var(--line); }
.feed-link {
  display: grid; grid-template-columns: 88px 1fr auto; gap: 16px; align-items: baseline;
  min-height: 56px; padding: 14px 8px; text-decoration: none; color: var(--ink);
  transition: background-color 150ms cubic-bezier(0.2, 0, 0, 1);
}
.feed-link:hover { background-color: var(--surface); }
.feed-link:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
.feed-date { font-size: 12px; color: var(--ink-soft); }
.feed-title { font-size: 16px; line-height: 1.4; font-weight: 700; font-family: var(--font-body); }
.feed-cat { font-size: 11px; color: var(--ink-soft); white-space: nowrap; }
.empty-line { color: var(--ink-soft); font-size: 13px; }

/* ---- sidebar ---- */
.feed-side { display: flex; flex-direction: column; gap: 32px; }
.ad-side { display: block; }
.side-block { border-top: 1px solid var(--line); padding-top: 16px; }
.side-head { font-family: var(--font-head); font-weight: 500; font-size: 16px; letter-spacing: 0.01em; text-transform: uppercase; color: var(--navy); margin: 0 0 12px; }
.side-list, .check-list { list-style: none; margin: 0; padding: 0; }
.side-link {
  display: flex; gap: 12px; align-items: center; min-height: 44px;
  text-decoration: none; color: var(--ink); font-size: 15px;
  transition: background-color 150ms cubic-bezier(0.2, 0, 0, 1);
}
.side-link:hover { background-color: var(--surface); }
.side-link:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
.side-icon { color: var(--accent); font-size: 13px; width: 24px; }
.check-item { display: flex; gap: 8px; font-size: 14px; line-height: 1.5; padding: 8px 0; border-bottom: 1px dotted var(--line); }
.check-mark { font-family: var(--font-mono); color: var(--accent); font-size: 12px; flex: 0 0 auto; }

/* ---- FAQ ---- */
.faq-section { background-color: var(--surface); border-top: 1px solid var(--line); padding: 48px 0; }
.faq-list { margin: 0; }
.faq-item { padding: 16px 0; border-bottom: 1px solid var(--line); }
.faq-q { font-weight: 700; font-size: 16px; margin: 0 0 8px; }
.faq-a { margin: 0; color: var(--ink-soft); line-height: 1.6; max-width: 70ch; }

/* ---- responsive ---- */
@media (max-width: 860px) {
  .header-grid { grid-template-columns: 1fr; gap: 24px; }
  .header-side { border-left: 0; border-top: 1px solid var(--line); padding-left: 0; padding-top: 16px; flex-direction: row; flex-wrap: wrap; gap: 32px; }
  .side-note { display: none; }
  .feed-grid { grid-template-columns: 1fr; gap: 40px; }
}
@media (max-width: 480px) {
  .page-header { padding: 32px 0; }
  .feed-link { grid-template-columns: 1fr; gap: 4px; padding: 14px 4px; }
  .feed-cat { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .alert-dot { animation: none; }
}
</style>
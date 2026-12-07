<script setup>
import { computed } from 'vue'
import { useNuxtApp } from '#app'
import SapeBlock from '@/components/SapeBlock.vue'

const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)

const heroTitle = computed(() => site.value?.heroTitle || 'Выбор хостинга и VPS: параметры, которые определяют цену и скорость')
const heroText = computed(() => site.value?.heroText || site.value?.tagline || 'Сравниваем тарифы, локацию серверов и SLA до оплаты, а не после.')
const heroKicker = computed(() => site.value?.heroKicker || 'console / hosting')

const articles = computed(() => {
  const tr = site.value?.articleTranslations || {}
  const slugs = Array.isArray(site.value?.featuredArticles) && site.value.featuredArticles.length
    ? site.value.featuredArticles
    : Object.keys(tr)
  return slugs
    .map((slug) => {
      const t = tr[slug] || {}
      if (!t.title) return null
      return { slug, ...t }
    })
    .filter(Boolean)
})

const lead = computed(() => articles.value[0] || null)
const rest = computed(() => articles.value.slice(1))

const faq = computed(() => {
  const items = site.value?.homeFaq || []
  if (!Array.isArray(items)) return []
  return items
    .map((f) => ({
      q: f.question || f.q || '',
      a: f.answer || f.a || '',
    }))
    .filter((f) => f.q && f.a)
})

const groups = computed(() => (Array.isArray(site.value?.groups) ? site.value.groups : []))
const categories = computed(() => (Array.isArray(site.value?.categories) ? site.value.categories : []))
const steps = computed(() => (Array.isArray(site.value?.howSteps) ? site.value.howSteps : []))

const feedInsertAt = 2

function fmtDate(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return d.toISOString().slice(0, 10)
}

const summaryStats = computed(() => [
  { label: 'статей в базе', value: String(articles.value.length).padStart(2, '0') },
  { label: 'категорий', value: String(categories.value.length).padStart(2, '0') },
  { label: 'разделов', value: String(groups.value.length).padStart(2, '0') },
  { label: 'проверок в FAQs', value: String(faq.value.length).padStart(2, '0') },
])
</script>

<template>
  <div class="console">
    <div class="grid-bg" aria-hidden="true"></div>

    <header class="topbar">
      <div class="brand">
        <span class="dot" aria-hidden="true"></span>
        <span class="brand-name">{{ site?.brand || 'hosting.console' }}</span>
      </div>
      <p class="topbar-path mono">/{{ site?.topic || 'hosting' }} :: index</p>
    </header>

    <section class="hero">
      <p class="kicker mono">{{ heroKicker }}</p>
      <h1 class="hero-title">{{ heroTitle }}</h1>
      <p class="hero-text">{{ heroText }}</p>
      <a
        v-if="site?.heroButton?.href"
        class="btn mono"
        :href="site.heroButton.href"
      >{{ site.heroButton.label || 'Смотреть подборку' }}</a>
    </section>

    <section class="stats mono" aria-label="Сводка по разделу">
      <div v-for="s in summaryStats" :key="s.label" class="stat">
        <span class="stat-value">{{ s.value }}</span>
        <span class="stat-label">{{ s.label }}</span>
      </div>
    </section>

    <section v-if="lead" class="lead">
      <div class="lead-tag mono">
        <span class="dot dot-sm" aria-hidden="true"></span>
        main entry
      </div>
      <a class="lead-link" :href="`/article/${lead.slug}`">
        <h2 class="lead-title">{{ lead.title }}</h2>
        <p v-if="lead.excerpt" class="lead-excerpt">{{ lead.excerpt }}</p>
        <div class="lead-meta mono">
          <span v-if="lead.categoryLabel">{{ lead.categoryLabel }}</span>
          <span v-if="lead.datePublished">{{ fmtDate(lead.datePublished) }}</span>
          <span v-if="lead.topicLabel">{{ lead.topicLabel }}</span>
        </div>
      </a>
    </section>

    <section v-if="rest.length" class="feed" aria-label="Лента материалов">
      <h3 class="feed-head mono">$ tail -n {{ rest.length }} ./articles.log</h3>
      <ol class="feed-list">
        <template v-for="(item, i) in rest" :key="item.slug">
          <li class="entry">
            <span class="entry-id mono">{{ String(i + 1).padStart(3, '0') }}</span>
            <div class="entry-body">
              <a class="entry-title" :href="`/article/${item.slug}`">{{ item.title }}</a>
              <p v-if="item.excerpt" class="entry-excerpt">{{ item.excerpt }}</p>
              <div class="entry-meta mono">
                <span v-if="item.categoryLabel">{{ item.categoryLabel }}</span>
                <span v-if="item.datePublished">ts={{ fmtDate(item.datePublished) }}</span>
              </div>
            </div>
            <span class="entry-state mono">ok</span>
          </li>
          <li v-if="i + 1 === feedInsertAt" class="sape-line">
            <SapeBlock :site="site" position="hosting-home-feed-mid" />
          </li>
        </template>
      </ol>
      <p v-if="!articles.length" class="empty mono">log is empty :: материалы ещё не добавлены</p>
    </section>

    <section v-if="groups.length" class="specs">
      <h3 class="sec-title">Разделы консоли</h3>
      <ul class="spec-list">
        <li v-for="g in groups" :key="g.id" class="spec-row">
          <span class="spec-icon mono" aria-hidden="true">[{{ String(groups.indexOf(g) + 1).padStart(2, '0') }}]</span>
          <div class="spec-body">
            <span class="spec-label">{{ g.label }}</span>
            <span v-if="g.description" class="spec-desc">{{ g.description }}</span>
          </div>
        </li>
      </ul>
    </section>

    <section v-if="steps.length" class="steps">
      <h3 class="sec-title">Порядок действий</h3>
      <ol class="step-list">
        <li v-for="(step, i) in steps" :key="i" class="step-row">
          <span class="step-num mono">{{ String(i + 1).padStart(2, '0') }}</span>
          <span class="step-text">{{ typeof step === 'string' ? step : step.title || step.text || '' }}</span>
        </li>
      </ol>
    </section>

    <section v-if="faq.length" class="faq">
      <h3 class="sec-title">Частые вопросы</h3>
      <details v-for="(f, i) in faq" :key="i" class="faq-item">
        <summary class="faq-q mono">{{ f.q }}</summary>
        <p class="faq-a">{{ f.a }}</p>
      </details>
    </section>

    <section v-if="categories.length" class="cats">
      <h3 class="sec-title">Категории</h3>
      <nav class="cat-nav" aria-label="Категории">
        <a
          v-for="c in categories"
          :key="c.id"
          class="cat mono"
          :href="`/category/${c.id}`"
        >{{ c.label || c.id }}</a>
      </nav>
    </section>

    <footer class="footer mono">
      <span v-if="site?.domain">{{ site.domain }}</span>
      <span class="foot-dot" aria-hidden="true"></span>
      <span>uptime: stable</span>
    </footer>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500;700&display=swap');

.console {
  --bg: oklch(0.175 0.012 250);
  --surface: oklch(0.215 0.014 250);
  --raised: oklch(0.26 0.016 250);
  --line: oklch(0.32 0.015 250);
  --text: oklch(0.9 0.008 240);
  --muted: oklch(0.72 0.012 240);
  --accent: oklch(0.82 0.14 195);
  --accent-dim: oklch(0.65 0.1 195);

  position: relative;
  min-height: 100vh;
  background: var(--bg);
  color: var(--text);
  font-family: 'IBM Plex Sans', system-ui, 'Segoe UI', sans-serif;
  font-size: 16px;
  line-height: 1.55;
  overflow-x: clip;
}

.mono {
  font-family: 'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
  font-variant-numeric: tabular-nums;
}

.grid-bg {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image: radial-gradient(oklch(0.45 0.03 195 / 0.16) 1px, transparent 1px);
  background-size: 24px 24px;
  mask-image: linear-gradient(to bottom, oklch(1 0 0 / 0.5), transparent 480px);
  -webkit-mask-image: linear-gradient(to bottom, oklch(1 0 0 / 0.5), transparent 480px);
}

.topbar {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 48px;
  padding: 8px 16px;
  border-bottom: 1px solid var(--line);
  background: var(--surface);
}

.brand {
  display: flex;
  align-items: center;
  gap: 8px;
}

.brand-name {
  font-weight: 600;
  letter-spacing: -0.01em;
}

.topbar-path {
  color: var(--muted);
  font-size: 12px;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--accent);
  animation: pulse 1.8s cubic-bezier(0.2, 0, 0, 1) infinite;
}

.dot-sm {
  width: 6px;
  height: 6px;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}

.hero {
  position: relative;
  padding: clamp(40px, 7vw, 72px) 16px 24px;
  max-width: 1080px;
  margin: 0 auto;
}

.kicker {
  color: var(--accent);
  font-size: 12px;
  letter-spacing: 0.02em;
  margin: 0 0 16px;
}

.hero-title {
  margin: 0 0 16px;
  font-size: clamp(28px, 4.6vw, 46px);
  line-height: 1.08;
  letter-spacing: -0.025em;
  font-weight: 600;
  max-width: 22ch;
}

.hero-text {
  margin: 0 0 24px;
  color: var(--muted);
  max-width: 56ch;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  min-width: 44px;
  padding: 12px 24px;
  border: 1px solid var(--accent-dim);
  color: var(--accent);
  text-decoration: none;
  font-size: 14px;
  background-color: transparent;
  transition: background-color 180ms cubic-bezier(0.2, 0, 0, 1),
    border-color 180ms cubic-bezier(0.2, 0, 0, 1),
    transform 180ms cubic-bezier(0.2, 0, 0, 1);
}

.btn:hover {
  background-color: oklch(0.82 0.14 195 / 0.08);
  border-color: var(--accent);
  transform: translateY(-1px);
}

.stats {
  position: relative;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 1px;
  background: var(--line);
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
}

.stat {
  background: var(--surface);
  padding: 16px;
}

.stat-value {
  display: block;
  font-size: 24px;
  font-weight: 700;
  color: var(--accent);
  letter-spacing: -0.02em;
}

.stat-label {
  display: block;
  font-size: 11px;
  color: var(--muted);
  margin-top: 4px;
}

.lead {
  position: relative;
  max-width: 1080px;
  margin: 0 auto;
  padding: 32px 16px 40px;
  border-bottom: 1px solid var(--line);
}

.lead-tag {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  color: var(--accent);
  margin-bottom: 16px;
  text-transform: lowercase;
}

.lead-link {
  display: block;
  text-decoration: none;
  color: inherit;
  transition: transform 180ms cubic-bezier(0.2, 0, 0, 1);
}

.lead-link:hover {
  transform: translateX(4px);
}

.lead-title {
  margin: 0 0 12px;
  font-size: clamp(22px, 3.2vw, 32px);
  line-height: 1.15;
  letter-spacing: -0.02em;
  font-weight: 600;
}

.lead-link:hover .lead-title {
  color: var(--accent);
}

.lead-excerpt {
  margin: 0 0 16px;
  color: var(--muted);
  max-width: 62ch;
}

.lead-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  font-size: 12px;
  color: var(--muted);
}

.feed {
  position: relative;
  max-width: 1080px;
  margin: 0 auto;
  padding: 32px 16px 40px;
}

.feed-head {
  font-size: 13px;
  color: var(--muted);
  margin: 0 0 16px;
}

.feed-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.entry {
  display: grid;
  grid-template-columns: 48px 1fr auto;
  gap: 16px;
  align-items: baseline;
  padding: 16px 8px;
  border-top: 1px solid var(--line);
  transition: background-color 180ms cubic-bezier(0.2, 0, 0, 1);
}

.entry:hover {
  background-color: var(--surface);
}

.entry-id {
  color: var(--accent-dim);
  font-size: 12px;
}

.entry-title {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  color: var(--text);
  text-decoration: none;
  font-weight: 500;
  letter-spacing: -0.01em;
  transition: color 180ms cubic-bezier(0.2, 0, 0, 1);
}

.entry-title:hover {
  color: var(--accent);
}

.entry-excerpt {
  margin: 4px 0 8px;
  color: var(--muted);
  font-size: 14px;
  max-width: 60ch;
}

.entry-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  font-size: 11px;
  color: var(--muted);
}

.entry-state {
  font-size: 11px;
  color: var(--accent);
  border: 1px solid var(--line);
  padding: 2px 8px;
}

.sape-line {
  padding: 8px;
}

.empty {
  color: var(--muted);
  font-size: 13px;
  padding: 24px 8px;
}

.specs, .steps, .faq, .cats {
  position: relative;
  max-width: 1080px;
  margin: 0 auto;
  padding: 32px 16px;
  border-top: 1px solid var(--line);
}

.sec-title {
  margin: 0 0 16px;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--muted);
  font-family: 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace;
}

.spec-list, .step-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.spec-row {
  display: flex;
  gap: 16px;
  align-items: flex-start;
  padding: 16px 8px;
  border-top: 1px solid var(--line);
}

.spec-icon {
  color: var(--accent);
  font-size: 13px;
  padding-top: 2px;
  flex-shrink: 0;
}

.spec-label {
  display: block;
  font-weight: 500;
  letter-spacing: -0.01em;
}

.spec-desc {
  display: block;
  color: var(--muted);
  font-size: 14px;
  margin-top: 4px;
  max-width: 60ch;
}

.step-row {
  display: flex;
  gap: 16px;
  padding: 12px 8px;
  border-top: 1px solid var(--line);
  align-items: baseline;
}

.step-num {
  color: var(--accent);
  font-size: 13px;
  flex-shrink: 0;
}

.step-text {
  max-width: 60ch;
}

.faq-item {
  border-top: 1px solid var(--line);
}

.faq-q {
  display: flex;
  align-items: center;
  min-height: 48px;
  padding: 12px 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: background-color 180ms cubic-bezier(0.2, 0, 0, 1);
  list-style: none;
}

.faq-q::-webkit-details-marker {
  display: none;
}

.faq-q::before {
  content: '+';
  color: var(--accent);
  margin-right: 12px;
  font-family: 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace;
}

.faq-item[open] .faq-q::before {
  content: '–';
}

.faq-q:hover {
  background-color: var(--surface);
}

.faq-a {
  margin: 0;
  padding: 0 8px 16px 34px;
  color: var(--muted);
  max-width: 64ch;
}

.cat-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.cat {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 8px 16px;
  border: 1px solid var(--line);
  color: var(--muted);
  text-decoration: none;
  font-size: 13px;
  background-color: var(--surface);
  transition: border-color 180ms cubic-bezier(0.2, 0, 0, 1),
    background-color 180ms cubic-bezier(0.2, 0, 0, 1),
    color 180ms cubic-bezier(0.2, 0, 0, 1);
}

.cat:hover {
  border-color: var(--accent-dim);
  color: var(--accent);
}

.footer {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border-top: 1px solid var(--line);
  background: var(--surface);
  color: var(--muted);
  font-size: 12px;
  max-width: none;
}

.foot-dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--accent-dim);
}

@media (max-width: 480px) {
  .entry {
    grid-template-columns: 40px 1fr;
  }

  .entry-state {
    display: none;
  }

  .lead-meta, .entry-meta {
    gap: 8px 16px;
  }
}
</style>
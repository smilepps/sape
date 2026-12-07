<script setup>
import { computed } from 'vue'
import { useNuxtApp } from '#app'
import SapeBlock from '@/components/SapeBlock.vue'

const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)

const brand = computed(() => site.value?.brand || site.value?.title || 'ДизайнКвартир')
const tagline = computed(() => site.value?.tagline || site.value?.description || '')
const heroTitle = computed(() => site.value?.heroTitle || 'Планировки и интерьеры, по которым видно логику пространства')
const heroText = computed(() => site.value?.heroText || '')

const articles = computed(() => {
  const t = site.value?.articleTranslations || {}
  const slugs = Array.isArray(site.value?.featuredArticles) && site.value.featuredArticles.length
    ? site.value.featuredArticles
    : Object.keys(t)
  return slugs
    .map((slug) => {
      const tr = t[slug]
      if (!tr || !tr.title) return null
      return { slug, ...tr }
    })
    .filter(Boolean)
})

const lead = computed(() => articles.value[0] || null)
const secondary = computed(() => articles.value.slice(1, 6))

const categories = computed(() => {
  const list = site.value?.categories
  return Array.isArray(list) ? list.filter((c) => c && c.id && c.label) : []
})

const steps = computed(() => {
  const list = site.value?.howSteps
  return Array.isArray(list) ? list.filter(Boolean) : []
})

function formatDate(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

const materials = [
  { name: 'Дуб, брашированный', tone: 'oklch(0.78 0.05 75)', pattern: 'wood' },
  { name: 'Микроцемент', tone: 'oklch(0.72 0.008 90)', pattern: 'stone' },
  { name: 'Лён, некрашеный', tone: 'oklch(0.85 0.02 85)', pattern: 'linen' },
  { name: 'Шлифованный травертин', tone: 'oklch(0.80 0.03 70)', pattern: 'stone' },
  { name: 'Сталь, матовая', tone: 'oklch(0.60 0.01 240)', pattern: 'metal' },
  { name: 'Стекло, речное', tone: 'oklch(0.88 0.02 180)', pattern: 'glass' }
]
</script>

<template>
  <div class="ih-root">
    <ClientOnly>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
      <link
        href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Manrope:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&display=swap"
        rel="stylesheet"
      />
      <template #fallback><span /></template>
    </ClientOnly>

    <header class="ih-masthead">
      <div class="ih-wrap ih-masthead-row">
        <div class="ih-brand-block">
          <NuxtLink v-if="site?.domain" to="/" class="ih-brand">{{ brand }}</NuxtLink>
          <span v-else class="ih-brand">{{ brand }}</span>
          <span class="ih-brand-rule" aria-hidden="true" />
          <span class="ih-brand-topic">{{ site?.topic || 'интерьеры и планировки' }}</span>
        </div>
        <nav v-if="categories.length" class="ih-nav" aria-label="Разделы">
          <NuxtLink
            v-for="c in categories.slice(0, 4)"
            :key="c.id"
            :to="`/category/${c.id}`"
            class="ih-nav-link"
          >{{ c.label }}</NuxtLink>
        </nav>
      </div>
    </header>

    <main class="ih-wrap">
      <!-- Вступление: левая колонка — заголовок, правая — вводный текст -->
      <section class="ih-intro">
        <h1 class="ih-title">{{ heroTitle }}</h1>
        <p v-if="heroText" class="ih-lede">{{ heroText }}</p>
      </section>

      <!-- Ведущий материал: крупная асимметричная композиция -->
      <section v-if="lead" class="ih-lead">
        <NuxtLink :to="`/article/${lead.slug}`" class="ih-lead-link">
          <div class="ih-lead-media">
            <img
              v-if="lead.image"
              :src="lead.image"
              :alt="lead.imageAlt || lead.title"
              loading="eager"
              class="ih-lead-img"
            />
            <div v-else class="ih-lead-placeholder" aria-hidden="true">
              <svg viewBox="0 0 4 3" preserveAspectRatio="none">
                <rect width="4" height="3" fill="oklch(0.88 0.02 85)" />
                <path d="M0 2.1 L1.4 1.2 L2.6 1.9 L4 0.9 V3 H0 Z" fill="oklch(0.80 0.04 120)" opacity="0.5" />
              </svg>
            </div>
          </div>
          <div class="ih-lead-body">
            <p class="ih-kicker">
              <span class="ih-kicker-cat">{{ lead.categoryLabel || lead.topicLabel || 'Материал' }}</span>
              <span v-if="lead.datePublished" class="ih-kicker-date">{{ formatDate(lead.datePublished) }}</span>
            </p>
            <h2 class="ih-lead-title">{{ lead.title }}</h2>
            <p v-if="lead.excerpt" class="ih-lead-excerpt">{{ lead.excerpt }}</p>
            <span class="ih-lead-cta">Смотреть материал</span>
          </div>
        </NuxtLink>
      </section>

      <!-- Рекламный слот после ведущего материала -->
      <SapeBlock :site="site" position="interior-home-after-lead" />

      <!-- Подборка: компактный список вместо карточек -->
      <section class="ih-secondary">
        <div class="ih-section-head">
          <h2 class="ih-section-title">Свежие разборы</h2>
          <span class="ih-section-count" v-if="secondary.length">{{ secondary.length }} материалов</span>
        </div>
        <ul v-if="secondary.length" class="ih-list">
          <li v-for="a in secondary" :key="a.slug" class="ih-list-item">
            <NuxtLink :to="`/article/${a.slug}`" class="ih-list-link">
              <span class="ih-list-date">{{ formatDate(a.datePublished) || '—' }}</span>
              <span class="ih-list-title">{{ a.title }}</span>
              <span class="ih-list-cat">{{ a.categoryLabel || a.topicLabel || '' }}</span>
            </NuxtLink>
          </li>
        </ul>
        <p v-else class="ih-empty">Материалы пока готовятся. Загляните позже.</p>
      </section>

      <!-- Палитра материалов и текстур -->
      <section class="ih-materials" aria-label="Материалы и текстуры">
        <div class="ih-section-head">
          <h2 class="ih-section-title">Из чего собираем интерьер</h2>
        </div>
        <div class="ih-swatch-row">
          <div v-for="m in materials" :key="m.name" class="ih-swatch">
            <span class="ih-swatch-chip" :class="`is-${m.pattern}`" :style="{ background: m.tone }" aria-hidden="true" />
            <span class="ih-swatch-name">{{ m.name }}</span>
          </div>
        </div>
      </section>

      <!-- Порядок работы: нумерованная строка, моноширинные цифры -->
      <section v-if="steps.length" class="ih-steps">
        <div class="ih-section-head">
          <h2 class="ih-section-title">Как проходит работа</h2>
        </div>
        <ol class="ih-step-row">
          <li v-for="(s, i) in steps.slice(0, 4)" :key="i" class="ih-step">
            <span class="ih-step-num">{{ String(i + 1).padStart(2, '0') }}</span>
            <span class="ih-step-text">{{ typeof s === 'string' ? s : (s.title || s.label || '') }}</span>
          </li>
        </ol>
      </section>

      <!-- Категории -->
      <nav v-if="categories.length" class="ih-cats" aria-label="Категории">
        <NuxtLink v-for="c in categories" :key="c.id" :to="`/category/${c.id}`" class="ih-cat">{{ c.label }}</NuxtLink>
      </nav>
    </main>

    <footer class="ih-footer">
      <div class="ih-wrap ih-footer-row">
        <span class="ih-footer-brand">{{ brand }}</span>
        <span class="ih-footer-note">{{ site?.description || 'Дизайн и планировки квартир' }}</span>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.ih-root {
  --canvas: oklch(0.955 0.009 85);
  --surface: oklch(0.985 0.006 85);
  --ink: oklch(0.24 0.012 60);
  --ink-soft: oklch(0.44 0.012 65);
  --line: oklch(0.85 0.012 80);
  --accent: oklch(0.50 0.075 45);
  --font-body: 'Manrope', 'Segoe UI', system-ui, sans-serif;
  --font-display: 'Cormorant Garamond', 'Georgia', 'Times New Roman', serif;
  --font-mono: 'JetBrains Mono', 'Consolas', 'Courier New', monospace;

  background:
    radial-gradient(1100px 500px at 85% -10%, oklch(0.93 0.02 140 / 0.55), transparent 60%),
    radial-gradient(900px 420px at -10% 30%, oklch(0.94 0.015 70 / 0.6), transparent 55%),
    var(--canvas);
  color: var(--ink);
  font-family: var(--font-body);
  font-weight: 400;
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
}

.ih-wrap {
  width: 100%;
  max-width: 1080px;
  margin: 0 auto;
  padding-left: 20px;
  padding-right: 20px;
}

/* Шапка */
.ih-masthead { border-bottom: 1px solid var(--line); }
.ih-masthead-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 64px;
  flex-wrap: wrap;
  padding-top: 8px;
  padding-bottom: 8px;
}
.ih-brand-block { display: flex; align-items: center; gap: 12px; min-width: 0; }
.ih-brand {
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--ink);
  text-decoration: none;
  white-space: nowrap;
}
a.ih-brand:hover { color: var(--accent); }
.ih-brand-rule { width: 24px; height: 1px; background: var(--line); flex: none; }
.ih-brand-topic {
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: lowercase;
  color: var(--ink-soft);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ih-nav { display: flex; flex-wrap: wrap; gap: 4px; }
.ih-nav-link {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 12px;
  font-size: 14px;
  color: var(--ink-soft);
  text-decoration: none;
  border-radius: 4px;
  transition: background-color 180ms cubic-bezier(0.2, 0, 0, 1), color 180ms cubic-bezier(0.2, 0, 0, 1);
}
.ih-nav-link:hover { background-color: oklch(0.9 0.015 85); color: var(--ink); }

/* Вступление */
.ih-intro { padding-top: 48px; padding-bottom: 32px; display: grid; gap: 16px; }
.ih-title {
  font-family: var(--font-display);
  font-weight: 500;
  font-size: clamp(30px, 5.4vw, 52px);
  line-height: 1.08;
  letter-spacing: -0.025em;
  max-width: 18ch;
  margin: 0;
}
.ih-lede {
  max-width: 56ch;
  margin: 0;
  font-size: 16px;
  font-weight: 300;
  color: var(--ink-soft);
}

/* Ведущий материал */
.ih-lead { padding-bottom: 48px; }
.ih-lead-link {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: 32px;
  align-items: stretch;
  text-decoration: none;
  color: inherit;
}
.ih-lead-media { min-height: 280px; }
.ih-lead-img, .ih-lead-placeholder svg {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  border: 1px solid var(--line);
}
.ih-lead-placeholder { height: 100%; }
.ih-lead-body { display: flex; flex-direction: column; justify-content: center; gap: 12px; padding: 8px 0; }
.ih-kicker {
  display: flex;
  gap: 12px;
  align-items: baseline;
  margin: 0;
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.06em;
  color: var(--ink-soft);
}
.ih-kicker-date { font-variant-numeric: tabular-nums; }
.ih-lead-title {
  font-family: var(--font-display);
  font-weight: 500;
  font-size: clamp(24px, 3.4vw, 34px);
  line-height: 1.14;
  letter-spacing: -0.02em;
  margin: 0;
  transition: color 180ms cubic-bezier(0.2, 0, 0, 1);
}
.ih-lead-link:hover .ih-lead-title { color: var(--accent); }
.ih-lead-excerpt { margin: 0; font-size: 15px; font-weight: 300; color: var(--ink-soft); max-width: 48ch; }
.ih-lead-cta {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  margin-top: 8px;
  font-family: var(--font-mono);
  font-size: 13px;
  letter-spacing: 0.04em;
  color: var(--accent);
  border-bottom: 1px solid currentColor;
  width: fit-content;
  transition: opacity 180ms cubic-bezier(0.2, 0, 0, 1);
}
.ih-lead-link:hover .ih-lead-cta { opacity: 0.75; }

/* Список */
.ih-secondary { padding-bottom: 56px; }
.ih-section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  border-top: 1px solid var(--line);
  padding-top: 16px;
  margin-bottom: 8px;
}
.ih-section-title {
  font-family: var(--font-display);
  font-weight: 500;
  font-size: clamp(20px, 2.6vw, 26px);
  letter-spacing: -0.02em;
  margin: 0;
}
.ih-section-count {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--ink-soft);
  font-variant-numeric: tabular-nums;
}
.ih-list { list-style: none; margin: 0; padding: 0; }
.ih-list-item { border-bottom: 1px solid var(--line); }
.ih-list-link {
  display: grid;
  grid-template-columns: 112px minmax(0, 1fr) auto;
  gap: 16px;
  align-items: baseline;
  padding: 14px 8px;
  min-height: 48px;
  text-decoration: none;
  color: inherit;
  transition: background-color 160ms cubic-bezier(0.2, 0, 0, 1);
}
.ih-list-link:hover { background-color: var(--surface); }
.ih-list-date {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--ink-soft);
  font-variant-numeric: tabular-nums;
}
.ih-list-title { font-size: 16px; font-weight: 500; transition: color 160ms cubic-bezier(0.2, 0, 0, 1); }
.ih-list-link:hover .ih-list-title { color: var(--accent); }
.ih-list-cat {
  font-size: 12px;
  color: var(--ink-soft);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 22ch;
}
.ih-empty { color: var(--ink-soft); font-size: 14px; margin: 8px 0 0; }

/* Палитра материалов */
.ih-materials {
  background: var(--surface);
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  margin-left: calc(50% - 50vw);
  margin-right: calc(50% - 50vw);
  padding: 32px max(20px, calc(50vw - 540px)) 40px;
}
.ih-swatch-row {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 24px;
}
.ih-swatch { display: flex; flex-direction: column; gap: 8px; }
.ih-swatch-chip {
  height: 64px;
  border: 1px solid oklch(0.78 0.015 80);
}
.is-wood {
  background-image: repeating-linear-gradient(
    92deg,
    transparent 0 6px,
    oklch(0.6 0.05 70 / 0.18) 6px 7px,
    transparent 7px 14px
  ) !important;
}
.is-stone {
  background-image: radial-gradient(circle at 25% 30%, oklch(0.6 0.02 80 / 0.2) 0 3px, transparent 4px),
    radial-gradient(circle at 70% 65%, oklch(0.62 0.02 75 / 0.18) 0 2px, transparent 3px) !important;
  background-size: 32px 28px, 24px 22px;
}
.is-linen {
  background-image: repeating-linear-gradient(0deg, transparent 0 3px, oklch(0.65 0.03 80 / 0.14) 3px 4px),
    repeating-linear-gradient(90deg, transparent 0 3px, oklch(0.65 0.03 80 / 0.14) 3px 4px) !important;
}
.is-metal {
  background-image: repeating-linear-gradient(90deg, transparent 0 2px, oklch(0.4 0.01 240 / 0.1) 2px 3px) !important;
}
.is-glass {
  background-image: linear-gradient(135deg, oklch(0.98 0.02 180 / 0.7) 0 30%, transparent 45%) !important;
}
.ih-swatch-name { font-size: 12px; color: var(--ink-soft); line-height: 1.35; }

/* Шаги работы */
.ih-steps { padding-top: 40px; padding-bottom: 48px; }
.ih-step-row {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 24px;
  counter-reset: step;
}
.ih-step { display: flex; flex-direction: column; gap: 8px; }
.ih-step-num {
  font-family: var(--font-mono);
  font-size: 13px;
  color: var(--accent);
  font-variant-numeric: tabular-nums;
}
.ih-step-text { font-size: 14px; font-weight: 300; color: var(--ink); }

/* Категории */
.ih-cats {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-bottom: 64px;
}
.ih-cat {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 16px;
  font-size: 14px;
  color: var(--ink);
  text-decoration: none;
  border: 1px solid var(--line);
  border-radius: 2px;
  background: transparent;
  transition: background-color 160ms cubic-bezier(0.2, 0, 0, 1), border-color 160ms cubic-bezier(0.2, 0, 0, 1);
}
.ih-cat:hover { background-color: var(--surface); border-color: var(--accent); }

/* Подвал */
.ih-footer { border-top: 1px solid var(--line); }
.ih-footer-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 24px;
  justify-content: space-between;
  align-items: baseline;
  padding-top: 24px;
  padding-bottom: 32px;
}
.ih-footer-brand { font-family: var(--font-display); font-size: 16px; font-weight: 600; }
.ih-footer-note { font-size: 12px; color: var(--ink-soft); }

a:focus-visible, .ih-list-link:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

/* Адаптив */
@media (max-width: 860px) {
  .ih-lead-link { grid-template-columns: 1fr; gap: 20px; }
  .ih-lead-media { min-height: 200px; max-height: 300px; }
  .ih-swatch-row { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .ih-step-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 560px) {
  .ih-intro { padding-top: 32px; }
  .ih-list-link { grid-template-columns: 88px minmax(0, 1fr); }
  .ih-list-cat { display: none; }
  .ih-swatch-row { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
  .ih-step-row { grid-template-columns: 1fr; gap: 16px; }
  .ih-materials { padding-left: 20px; padding-right: 20px; }
}
</style>
<script setup>
import { computed } from 'vue'
import { useNuxtApp } from '#app'
import { formatArticleDate } from '@/composables/article-date'
import SapeBlock from '@/components/SapeBlock.vue'

const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)

const translations = computed(() => {
  const s = site.value
  return s && s.articleTranslations && typeof s.articleTranslations === 'object'
    ? s.articleTranslations
    : {}
})

const articles = computed(() => {
  const s = site.value
  const map = translations.value
  const slugs = Array.isArray(s?.featuredArticles) && s.featuredArticles.length
    ? s.featuredArticles
    : Object.keys(map)
  const out = []
  for (const slug of slugs) {
    const t = map[slug]
    if (!t || !t.title) continue
    out.push({ slug, ...t })
  }
  return out
})

const lead = computed(() => articles.value[0] || null)
const listArticles = computed(() => articles.value.slice(1, 9))

const defaultSteps = [
  {
    title: 'Замер и план материалов',
    text: 'Обмеры по периметру, расчёт площади стен и пола, закупка с запасом 10 процентов на подрезку.'
  },
  {
    title: 'Демонтаж и подготовка',
    text: 'Снятие старых покрытий, грунтовка, выравнивание откосов. Пыль убираем сразу, не в конце.'
  },
  {
    title: 'Черновой этап',
    text: 'Шпаклёвка в два слоя, шлифовка сеткой P80, контроль лампой сбоку: раковины видны только на косом свете.'
  },
  {
    title: 'Финишное покрытие',
    text: 'Краска или обои в два прохода, межслойная сушка по регламенту производителя, финальная проверка при дневном свете.'
  }
]

const steps = computed(() => {
  const raw = site.value?.howSteps
  if (!Array.isArray(raw) || !raw.length) return defaultSteps
  return raw
    .map((item, i) => {
      if (typeof item === 'string') return { title: item, text: '' }
      const title = item?.title || item?.label || `Шаг ${i + 1}`
      const text = item?.text || item?.description || ''
      return { title, text }
    })
    .slice(0, 8)
})

const checklist = computed(() => {
  const raw = site.value?.checklist
  if (!Array.isArray(raw) || !raw.length) return []
  return raw
    .map(item => (typeof item === 'string' ? item : item?.text || item?.label || ''))
    .filter(Boolean)
    .slice(0, 12)
})

const faq = computed(() => {
  const raw = site.value?.homeFaq
  if (!Array.isArray(raw) || !raw.length) return []
  return raw
    .map(item => ({
      q: item?.q || item?.question || '',
      a: item?.a || item?.answer || ''
    }))
    .filter(x => x.q && x.a)
    .slice(0, 4)
})

const categories = computed(() => {
  const raw = site.value?.categories
  return Array.isArray(raw) ? raw.filter(c => c && c.id && c.label).slice(0, 8) : []
})

const heroTitle = computed(() =>
  site.value?.heroTitle || site.value?.title || 'Ремонт и отделка по шагам'
)
const heroText = computed(
  () => site.value?.heroText || site.value?.description ||
    'Пошаговые руководства: замеры, материалы, подготовка поверхностей и финишная отделка без типичных ошибок.'
)
</script>

<template>
  <div class="rm">
    <!-- Шапка: асимметричная, лид-статья крупно -->
    <header class="rm-hero">
      <div class="rm-hero-grid">
        <div class="rm-hero-main">
          <p class="rm-kicker">{{ site?.sape ? 'SAPE · ' : '' }}{{ site?.topic || 'Ремонт и отделка' }}</p>
          <h1 class="rm-title">{{ heroTitle }}</h1>
          <p class="rm-lead-text">{{ heroText }}</p>
          <nav v-if="categories.length" class="rm-cats" aria-label="Разделы">
            <NuxtLink
              v-for="c in categories"
              :key="c.id"
              :to="`/category/${c.id}`"
              class="rm-cat-chip"
            >{{ c.label }}</NuxtLink>
          </nav>
        </div>
        <aside v-if="lead" class="rm-lead">
          <p class="rm-mono-label">Главный разбор</p>
          <NuxtLink :to="`/article/${lead.slug}`" class="rm-lead-link">
            <img
              v-if="lead.image"
              :src="lead.image"
              :alt="lead.imageAlt || lead.title"
              class="rm-lead-img"
              loading="eager"
            >
            <h2 class="rm-lead-title">{{ lead.title }}</h2>
          </NuxtLink>
          <p v-if="lead.excerpt" class="rm-lead-excerpt">{{ lead.excerpt }}</p>
          <p v-if="lead.datePublished" class="rm-mono rm-lead-date">{{ formatArticleDate(lead.datePublished) }}</p>
        </aside>
      </div>
    </header>

    <!-- Линейка-разделитель -->
    <div class="rm-ruler" aria-hidden="true"></div>

    <!-- Пошаговый таймлайн -->
    <section class="rm-process">
      <h2 class="rm-h2">Порядок работ от замера до финиша</h2>
      <ol class="rm-steps">
        <li v-for="(step, i) in steps" :key="i" class="rm-step">
          <span class="rm-step-num">{{ String(i + 1).padStart(2, '0') }}</span>
          <div class="rm-step-body">
            <h3 class="rm-step-title">{{ step.title }}</h3>
            <p v-if="step.text" class="rm-step-text">{{ step.text }}</p>
          </div>
        </li>
      </ol>
      <p v-if="!steps.length" class="rm-empty">Пошаговый план пока готовится.</p>
    </section>

    <!-- Реклама после блока шагов -->
    <SapeBlock :site="site" position="remont-home-after-process" />

    <!-- До / После -->
    <section class="rm-ba">
      <h2 class="rm-h2">До и после: что меняется на объекте</h2>
      <div class="rm-ba-grid">
        <div class="rm-ba-col">
          <p class="rm-mono-label rm-ba-tag">До</p>
          <ul class="rm-ba-list">
            <li>Стены с трещинами и отслоившейся краской</li>
            <li>Старое покрытие скрипит и бьётся</li>
            <li>Розетки и выключатели со щелчками</li>
          </ul>
        </div>
        <div class="rm-ba-divider" aria-hidden="true"></div>
        <div class="rm-ba-col">
          <p class="rm-mono-label rm-ba-tag rm-ba-tag-accent">После</p>
          <ul class="rm-ba-list">
            <li>Выровненные стены под покраску или обои</li>
            <li>Новое покрытие без скрипа и перепадов</li>
            <li>Проверенная электрика с запасом линий</li>
          </ul>
        </div>
      </div>
    </section>

    <!-- Чек-лист -->
    <section v-if="checklist.length" class="rm-check">
      <h2 class="rm-h2">Короткий чек-лист перед стартом</h2>
      <ul class="rm-check-grid">
        <li v-for="(item, i) in checklist" :key="i" class="rm-check-item">
          <span class="rm-check-box" aria-hidden="true"></span>
          <span>{{ item }}</span>
        </li>
      </ul>
    </section>

    <!-- Список материалов -->
    <section v-if="listArticles.length" class="rm-list">
      <h2 class="rm-h2">Руководства и разборы</h2>
      <table class="rm-table">
        <thead>
          <tr>
            <th class="rm-th">Тема</th>
            <th class="rm-th rm-th-num">Дата</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in listArticles" :key="a.slug">
            <td>
              <NuxtLink :to="`/article/${a.slug}`" class="rm-row-link">
                <span class="rm-row-title">{{ a.title }}</span>
                <span v-if="a.excerpt" class="rm-row-excerpt">{{ a.excerpt }}</span>
              </NuxtLink>
            </td>
            <td class="rm-row-date rm-mono">{{ formatArticleDate(a.datePublished || a.dateModified) || '—' }}</td>
          </tr>
        </tbody>
      </table>
    </section>

    <!-- FAQ -->
    <section v-if="faq.length" class="rm-faq">
      <h2 class="rm-h2">Частые вопросы</h2>
      <div v-for="(f, i) in faq" :key="i" class="rm-faq-item">
        <p class="rm-faq-q">{{ f.q }}</p>
        <p class="rm-faq-a">{{ f.a }}</p>
      </div>
    </section>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap');

.rm {
  --canvas: oklch(0.972 0.006 85);
  --surface: oklch(0.99 0.004 85);
  --ink: oklch(0.24 0.018 255);
  --ink-soft: oklch(0.42 0.02 255);
  --line: oklch(0.84 0.012 85);
  --accent: oklch(0.52 0.14 250);
  --accent-soft: oklch(0.93 0.03 250);
  --font-head: 'Oswald', 'Arial Narrow', Arial, sans-serif;
  --font-body: system-ui, 'Segoe UI', 'Helvetica Neue', sans-serif;
  --font-mono: 'IBM Plex Mono', 'Consolas', monospace;
  background: var(--canvas);
  color: var(--ink);
  font-family: var(--font-body);
  line-height: 1.55;
  font-size: 16px;
}

.rm-mono { font-family: var(--font-mono); font-variant-numeric: tabular-nums; font-size: 0.8125rem; color: var(--ink-soft); }
.rm-mono-label { font-family: var(--font-mono); font-variant-numeric: tabular-nums; font-size: 0.75rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--ink-soft); margin: 0 0 8px; }
.rm-kicker { font-family: var(--font-mono); font-size: 0.8125rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--accent); margin: 0 0 12px; }
.rm-h2 { font-family: var(--font-head); font-weight: 600; letter-spacing: -0.02em; font-size: clamp(1.375rem, 1.1rem + 1.2vw, 1.875rem); margin: 0 0 24px; }

/* Hero */
.rm-hero { padding: 48px 24px 40px; max-width: 1120px; margin: 0 auto; }
.rm-hero-grid { display: grid; grid-template-columns: 1.4fr 1fr; gap: 48px; align-items: start; }
.rm-title { font-family: var(--font-head); font-weight: 700; letter-spacing: -0.025em; line-height: 1.05; font-size: clamp(2rem, 1.4rem + 3vw, 3.5rem); margin: 0 0 16px; }
.rm-lead-text { max-width: 56ch; color: var(--ink-soft); margin: 0 0 24px; }
.rm-cats { display: flex; flex-wrap: wrap; gap: 8px; }
.rm-cat-chip {
  display: inline-flex; align-items: center; min-height: 44px;
  padding: 8px 16px; border: 1px solid var(--line); border-radius: 2px;
  background: var(--surface); color: var(--ink); font-size: 0.875rem; text-decoration: none;
  transition: border-color 180ms cubic-bezier(0.2, 0, 0, 1), background-color 180ms cubic-bezier(0.2, 0, 0, 1);
}
.rm-cat-chip:hover, .rm-cat-chip:focus-visible { border-color: var(--accent); color: var(--accent); outline: none; }
.rm-lead-link { text-decoration: none; color: inherit; display: block; transition: opacity 180ms cubic-bezier(0.2, 0, 0, 1); }
.rm-lead-link:hover { opacity: 0.85; }
.rm-lead-img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; border: 1px solid var(--line); border-radius: 2px; margin-bottom: 12px; display: block; }
.rm-lead-title { font-family: var(--font-head); font-weight: 600; letter-spacing: -0.02em; line-height: 1.15; font-size: 1.25rem; margin: 0; }
.rm-lead-link:hover .rm-lead-title { color: var(--accent); }
.rm-lead-excerpt { font-size: 0.9375rem; color: var(--ink-soft); margin: 8px 0; }

/* Линейка-разделитель: тики измерительной ленты */
.rm-ruler {
  height: 16px; max-width: 1120px; margin: 0 auto; padding: 0 24px;
  background-image:
    repeating-linear-gradient(90deg, var(--line) 0, var(--line) 1px, transparent 1px, transparent 8px),
    repeating-linear-gradient(90deg, var(--ink-soft) 0, var(--ink-soft) 1px, transparent 1px, transparent 40px);
  background-size: 100% 6px, 100% 12px;
  background-position: bottom;
  background-repeat: repeat-x;
}

.rm-process, .rm-ba, .rm-check, .rm-list, .rm-faq { max-width: 1120px; margin: 0 auto; padding: 48px 24px 8px; }
.rm-faq { padding-bottom: 64px; }

/* Таймлайн шагов */
.rm-steps { list-style: none; margin: 0; padding: 0; position: relative; }
.rm-step { display: grid; grid-template-columns: 56px 1fr; gap: 16px; position: relative; padding-bottom: 32px; }
.rm-step:last-child { padding-bottom: 8px; }
.rm-step:not(:last-child)::before { content: ''; position: absolute; left: 27px; top: 56px; bottom: 0; width: 1px; background: var(--line); }
.rm-step-num {
  width: 56px; height: 56px; display: flex; align-items: center; justify-content: center;
  font-family: var(--font-mono); font-variant-numeric: tabular-nums; font-size: 1.125rem; font-weight: 500;
  color: var(--accent); background: var(--accent-soft); border: 1px solid var(--accent); border-radius: 2px;
}
.rm-step-title { font-family: var(--font-head); font-weight: 600; letter-spacing: -0.015em; font-size: 1.125rem; margin: 0 0 4px; padding-top: 2px; }
.rm-step-text { margin: 0; color: var(--ink-soft); max-width: 62ch; }

/* До/После */
.rm-ba-grid { display: grid; grid-template-columns: 1fr auto 1fr; gap: 32px; align-items: start; }
.rm-ba-divider { width: 1px; align-self: stretch; background: repeating-linear-gradient(180deg, var(--line) 0, var(--line) 6px, transparent 6px, transparent 12px); }
.rm-ba-list { margin: 0; padding: 0; list-style: none; }
.rm-ba-list li { padding: 8px 0; border-bottom: 1px solid var(--line); font-size: 0.9375rem; }
.rm-ba-list li:last-child { border-bottom: none; }
.rm-ba-tag-accent { color: var(--accent); }

/* Чек-лист */
.rm-check-grid { margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: 1fr 1fr; gap: 8px 32px; }
.rm-check-item { display: flex; align-items: flex-start; gap: 12px; padding: 8px 0; border-bottom: 1px solid var(--line); font-size: 0.9375rem; }
.rm-check-box { flex: none; width: 18px; height: 18px; margin-top: 2px; border: 1px solid var(--accent); border-radius: 2px; background: var(--surface); }

/* Таблица материалов */
.rm-table { width: 100%; border-collapse: collapse; }
.rm-th { font-family: var(--font-mono); font-size: 0.75rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--ink-soft); text-align: left; font-weight: 500; padding: 8px 8px 8px 0; border-bottom: 1px solid var(--ink); }
.rm-th-num { text-align: right; white-space: nowrap; }
.rm-table td { padding: 12px 8px 12px 0; border-bottom: 1px solid var(--line); vertical-align: top; }
.rm-row-link {
  display: flex; flex-direction: column; gap: 4px; min-height: 44px; justify-content: center;
  text-decoration: none; color: inherit; transition: color 180ms cubic-bezier(0.2, 0, 0, 1);
}
.rm-row-link:hover .rm-row-title, .rm-row-link:focus-visible .rm-row-title { color: var(--accent); }
.rm-row-title { font-weight: 600; font-size: 1rem; transition: color 180ms cubic-bezier(0.2, 0, 0, 1); }
.rm-row-excerpt { font-size: 0.875rem; color: var(--ink-soft); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.rm-row-date { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }

/* FAQ */
.rm-faq-item { padding: 16px 0; border-bottom: 1px solid var(--line); }
.rm-faq-q { font-weight: 600; margin: 0 0 4px; }
.rm-faq-a { margin: 0; color: var(--ink-soft); max-width: 68ch; }
.rm-empty { color: var(--ink-soft); font-size: 0.9375rem; }

/* Мобильная версия 360–390px */
@media (max-width: 720px) {
  .rm-hero-grid { grid-template-columns: 1fr; gap: 32px; }
  .rm-ba-grid { grid-template-columns: 1fr; gap: 24px; }
  .rm-ba-divider { width: 100%; height: 1px; }
  .rm-check-grid { grid-template-columns: 1fr; }
  .rm-step { grid-template-columns: 44px 1fr; }
  .rm-step-num { width: 44px; height: 44px; font-size: 1rem; }
  .rm-step:not(:last-child)::before { left: 21px; top: 44px; }
  .rm-row-excerpt { display: none; }
}
</style>
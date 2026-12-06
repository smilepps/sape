<template>
  <BioHome v-if="isBio" />
  <div v-else class="home-page" :class="`variant-${site?.layoutVariant || 'default'}`">
    <!-- ============ HERO ============ -->
    <section v-if="blockOn('hero')" class="home-hero">
      <div class="shell hero-grid" :class="{ 'hero-grid--single': !site?.heroImage }">
        <div class="hero-copy">
          <div class="home-kicker" v-if="site?.heroKicker">{{ site.heroKicker }}</div>
          <h1 class="home-title">{{ site?.heroTitle }}</h1>
          <p class="home-text">{{ site?.heroText }}</p>
          <div class="hero-actions">
            <a v-if="heroLink" class="home-button" :href="heroLink">
              {{ site?.heroButton || ui.readMore }}
            </a>
            <a class="home-button home-button--ghost" href="/catalog">{{ ui.allArticles }}</a>
          </div>
          <ul v-if="heroStats.length" class="hero-stats" role="list">
            <li v-for="s in heroStats" :key="s.label">
              <strong>{{ s.value }}</strong><span>{{ s.label }}</span>
            </li>
          </ul>
        </div>
        <div v-if="site?.heroImage" class="hero-art">
          <img :src="site.heroImage" :alt="site.heroImageAlt || site.heroTitle" />
        </div>
      </div>
    </section>

    <!-- ============ TOPICS ============ -->
    <section v-if="blockOn('topics') && topics.length" class="home-section">
      <div class="section-heading section-heading--row">
        <h2>{{ site?.topicsTitle || ui.topicsTitle }}</h2>
        <a class="section-link" href="/catalog">{{ ui.allArticles }} →</a>
      </div>
      <div class="topic-grid">
        <a v-for="topic in topics" :key="topic.id || topic.label" class="topic-card" :href="categoryHref(topic)">
          <span class="topic-icon" aria-hidden="true">{{ topicIcon(topic) }}</span>
          <h3>{{ topic.label }}</h3>
          <p v-if="topic.description">{{ topic.description }}</p>
          <span v-if="topicCount(topic)" class="topic-count">{{ topicCount(topic) }} {{ ui.articlesWord }}</span>
          <span class="topic-arrow" aria-hidden="true">→</span>
        </a>
      </div>
    </section>

    <!-- ============ FEATURE / EDITORIAL ============ -->
    <section v-if="blockOn('feature') && (site?.featureText || site?.featureTitle)" class="home-section">
      <div class="feature-panel">
        <div class="feature-mark" aria-hidden="true">◆</div>
        <div class="feature-body">
          <h2>{{ site?.featureTitle || ui.featureTitle }}</h2>
          <p>{{ site.featureText }}</p>
        </div>
      </div>
    </section>

    <!-- ============ HOW / EDITORIAL APPROACH ============ -->
    <section v-if="blockOn('how')" class="home-section">
      <div class="section-heading"><h2>{{ ui.howTitle }}</h2></div>
      <div class="how-grid">
        <div v-for="(step, i) in howSteps" :key="i" class="how-card">
          <div class="how-num" aria-hidden="true">{{ String(i + 1).padStart(2, '0') }}</div>
          <h3>{{ step.title }}</h3>
          <p>{{ step.text }}</p>
        </div>
      </div>
    </section>

    <!-- ============ ARTICLES ============ -->
    <section v-if="blockOn('articles') && featuredArticles.length" class="home-section">
      <div class="section-heading section-heading--row">
        <h2>{{ site?.articlesTitle || ui.articlesTitle }}</h2>
        <a class="section-link" href="/catalog">{{ ui.allArticles }} →</a>
      </div>
      <div class="article-grid">
        <article v-for="article in featuredArticles" :key="article.slug" class="article-card">
          <a class="article-card-image-link" :href="`/article/${article.slug}`">
            <img class="article-card-image" :src="article.image || '/assets/hero.svg'" :alt="article.title" loading="lazy" />
          </a>
          <div class="article-card-body">
            <div class="article-card-meta">{{ article.categoryLabel }}</div>
            <h3 class="article-card-title"><a :href="`/article/${article.slug}`">{{ article.title }}</a></h3>
            <p class="article-card-excerpt">{{ article.excerpt }}</p>
            <a class="article-card-read" :href="`/article/${article.slug}`">{{ ui.readMore }} →</a>
          </div>
        </article>
      </div>
    </section>

    <!-- ============ CHECKLIST ============ -->
    <section v-if="blockOn('checklist') && checklist.length" class="home-section">
      <div class="checklist-panel">
        <div class="checklist-head">
          <span class="checklist-kicker">{{ ui.checklistKicker }}</span>
          <h2>{{ ui.checklistTitle }}</h2>
          <p>{{ ui.checklistText }}</p>
        </div>
        <ul class="checklist-list" role="list">
          <li v-for="(item, i) in checklist" :key="i">{{ item }}</li>
        </ul>
      </div>
    </section>

    <!-- ============ FAQ ============ -->
    <section v-if="blockOn('faq') && homeFaq.length" class="home-section">
      <div class="section-heading"><h2>{{ ui.faqTitle }}</h2></div>
      <div class="faq-list">
        <details v-for="(q, i) in homeFaq" :key="i" class="faq-item">
          <summary>{{ q.question }}</summary>
          <p>{{ q.answer }}</p>
        </details>
      </div>
    </section>

    <!-- ============ SOURCES / TRUST (E-E-A-T) ============ -->
    <section v-if="blockOn('sources')" class="home-section">
      <div class="trust-panel">
        <div class="trust-item"><strong>{{ ui.trustExperience }}</strong><span>{{ ui.trustExperienceText }}</span></div>
        <div class="trust-item"><strong>{{ ui.trustExpertise }}</strong><span>{{ ui.trustExpertiseText }}</span></div>
        <div class="trust-item"><strong>{{ ui.trustAuthority }}</strong><span>{{ ui.trustAuthorityText }}</span></div>
        <div class="trust-item"><strong>{{ ui.trustTrust }}</strong><span>{{ ui.trustTrustText }}</span></div>
      </div>
    </section>

    <!-- ============ NOTE ============ -->
    <section v-if="blockOn('note') && (site?.noteText || site?.noteTitle)" class="home-section">
      <div class="home-note">
        <h2>{{ site?.noteTitle || ui.noteTitle }}</h2>
        <p>{{ site.noteText }}</p>
      </div>
    </section>

    <!-- ============ CTA ============ -->
    <section v-if="blockOn('cta')" class="home-section">
      <div class="cta-panel">
        <h2>{{ ui.ctaTitle }}</h2>
        <p>{{ ui.ctaText }}</p>
        <a class="home-button" href="/catalog">{{ ui.allArticles }}</a>
      </div>
    </section>

    <SapeBlock :site="site" position="home-after-feature" />
  </div>
</template>

<script setup>
import { computed, defineAsyncComponent } from 'vue'
import { useNuxtApp } from '#app'
import SapeBlock from '@/components/SapeBlock.vue'

const BioHome = defineAsyncComponent(() => import('@/components/bio/BioHome.vue'))

const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)
const lang = computed(() => site.value?.lang || 'en')

const isBio = computed(() => {
  const host = String(site.value?.domain || nuxtApp.$siteHost || '').toLowerCase()
  return host === 'bio.com' || host === 'bio.localhost'
})

const UI = {
  en: {
    topicsTitle: 'Topics', featureTitle: 'Editorial approach', articlesTitle: 'Latest articles',
    allArticles: 'All articles', readMore: 'Read article', noteTitle: 'A note on accuracy',
    articlesWord: 'articles', howTitle: 'How we work', checklistKicker: 'Quick start',
    checklistTitle: 'Checklist', checklistText: 'Key points to remember for this topic.',
    faqTitle: 'Frequently asked questions', trustExperience: 'Experience', trustExperienceText: 'Based on real-world practice and concrete examples.',
    trustExpertise: 'Expertise', trustExpertiseText: 'Correct terminology and deep topic coverage.',
    trustAuthority: 'Authority', trustAuthorityText: 'Authoritative sources: standards, primary references.',
    trustTrust: 'Trust', trustTrustText: 'Verifiable facts, named author, no conflicts.',
    ctaTitle: 'Ready to dive deeper?', ctaText: 'Browse the full catalog of articles and practical guides.',
  },
  ru: {
    topicsTitle: 'Темы', featureTitle: 'Редакционный подход', articlesTitle: 'Свежие статьи',
    allArticles: 'Все статьи', readMore: 'Читать статью', noteTitle: 'Важно знать',
    articlesWord: 'статей', howTitle: 'Как мы работаем', checklistKicker: 'Быстрый старт',
    checklistTitle: 'Чек-лист', checklistText: 'Ключевые пункты, которые стоит запомнить по теме.',
    faqTitle: 'Частые вопросы', trustExperience: 'Опыт', trustExperienceText: 'Основано на реальной практике и конкретных примерах.',
    trustExpertise: 'Экспертность', trustExpertiseText: 'Корректная терминология и глубокое раскрытие темы.',
    trustAuthority: 'Авторитетность', trustAuthorityText: 'Авторитетные источники: стандарты, первичные справочники.',
    trustTrust: 'Доверие', trustTrustText: 'Проверяемые факты, указанный автор, без противоречий.',
    ctaTitle: 'Готовы узнать больше?', ctaText: 'Посмотрите полный каталог статей и практических гайдов.',
  },
  es: { topicsTitle: 'Temas', featureTitle: 'Enfoque editorial', articlesTitle: 'Últimos artículos', allArticles: 'Todos los artículos', readMore: 'Leer artículo', noteTitle: 'Nota sobre la precisión', articlesWord: 'artículos', howTitle: 'Cómo trabajamos', checklistKicker: 'Inicio rápido', checklistTitle: 'Lista', checklistText: 'Puntos clave.', faqTitle: 'Preguntas frecuentes', trustExperience: 'Experiencia', trustExperienceText: 'Basado en la práctica real.', trustExpertise: 'Experiencia', trustExpertiseText: 'Terminología correcta.', trustAuthority: 'Autoridad', trustAuthorityText: 'Fuentes autorizadas.', trustTrust: 'Confianza', trustTrustText: 'Hechos verificables.', ctaTitle: '¿Listo para profundizar?', ctaText: 'Explore el catálogo completo.' },
  de: { topicsTitle: 'Themen', featureTitle: 'Redaktioneller Ansatz', articlesTitle: 'Neueste Artikel', allArticles: 'Alle Artikel', readMore: 'Artikel lesen', noteTitle: 'Hinweis zur Genauigkeit', articlesWord: 'Artikel', howTitle: 'Wie wir arbeiten', checklistKicker: 'Schnellstart', checklistTitle: 'Checkliste', checklistText: 'Wichtige Punkte.', faqTitle: 'Häufige Fragen', trustExperience: 'Erfahrung', trustExperienceText: 'Basierend auf Praxis.', trustExpertise: 'Expertise', trustExpertiseText: 'Korrekte Terminologie.', trustAuthority: 'Autorität', trustAuthorityText: 'Autorisierte Quellen.', trustTrust: 'Vertrauen', trustTrustText: 'Überprüfbare Fakten.', ctaTitle: 'Bereit für mehr?', ctaText: 'Durchsuchen Sie den Katalog.' },
  fr: { topicsTitle: 'Sujets', featureTitle: 'Approche éditoriale', articlesTitle: 'Derniers articles', allArticles: 'Tous les articles', readMore: 'Lire l’article', noteTitle: 'Note sur la précision', articlesWord: 'articles', howTitle: 'Comment nous travaillons', checklistKicker: 'Démarrage rapide', checklistTitle: 'Check-list', checklistText: 'Points clés.', faqTitle: 'Questions fréquentes', trustExperience: 'Expérience', trustExperienceText: 'Basé sur la pratique.', trustExpertise: 'Expertise', trustExpertiseText: 'Terminologie correcte.', trustAuthority: 'Autorité', trustAuthorityText: 'Sources autorisées.', trustTrust: 'Confiance', trustTrustText: 'Faits vérifiables.', ctaTitle: 'Prêt à approfondir ?', ctaText: 'Parcourez le catalogue.' },
  zh: { topicsTitle: '主题', featureTitle: '编辑原则', articlesTitle: '最新文章', allArticles: '全部文章', readMore: '阅读文章', noteTitle: '准确性说明', articlesWord: '篇文章', howTitle: '我们的工作方式', checklistKicker: '快速开始', checklistTitle: '清单', checklistText: '要点。', faqTitle: '常见问题', trustExperience: '经验', trustExperienceText: '基于实践。', trustExpertise: '专业', trustExpertiseText: '术语正确。', trustAuthority: '权威', trustAuthorityText: '权威来源。', trustTrust: '信任', trustTrustText: '可验证事实。', ctaTitle: '准备深入了解？', ctaText: '浏览完整目录。' },
  ja: { topicsTitle: 'トピック', featureTitle: '編集方針', articlesTitle: '最新記事', allArticles: 'すべての記事', readMore: '記事を読む', noteTitle: '正確性について', articlesWord: '記事', howTitle: '私たちの取り組み', checklistKicker: 'クイックスタート', checklistTitle: 'チェックリスト', checklistText: '要点。', faqTitle: 'よくある質問', trustExperience: '経験', trustExperienceText: '実践に基づく。', trustExpertise: '専門性', trustExpertiseText: '正しい用語。', trustAuthority: '権威', trustAuthorityText: '信頼できる情報源。', trustTrust: '信頼', trustTrustText: '検証可能な事実。', ctaTitle: 'さらに詳しく？', ctaText: 'カタログを見る。' },
}

const ui = computed(() => UI[lang.value] || UI.en)

// Which homepage blocks to render — driven by site.homeBlocks, with safe defaults
const DEFAULT_BLOCKS = ['hero', 'topics', 'feature', 'articles', 'note']
const blocks = computed(() => {
  const hb = site.value?.homeBlocks
  return Array.isArray(hb) && hb.length ? hb : DEFAULT_BLOCKS
})
function blockOn(name) {
  return blocks.value.includes(name)
}

const topics = computed(() => {
  const groups = site.value?.groups || site.value?.navSections || []
  return groups.slice(0, 6)
})

const translations = computed(() => site.value?.articleTranslations || {})

function topicCount(topic) {
  const id = (topic?.id || topic?.label || '').toLowerCase()
  if (!id) return 0
  const arts = Object.values(translations.value)
  return arts.filter((a) => {
    const c = (a.category || a.topic || a.group || '').toLowerCase()
    return c === id
  }).length
}

const featuredArticles = computed(() => {
  const t = translations.value
  const configured = Array.isArray(site.value?.featuredArticles) ? site.value.featuredArticles : []
  const slugs = configured.length ? configured : Object.keys(t)
  return slugs.slice(0, 6).map((slug) => {
    const article = t[slug] || {}
    return {
      slug,
      title: article.title || slug,
      excerpt: article.excerpt || '',
      categoryLabel: article.categoryLabel || article.topicLabel || '',
      image: article.image || '/assets/hero.svg',
    }
  })
})

const heroLink = computed(() => {
  if (site.value?.heroLink) return site.value.heroLink
  const first = featuredArticles.value[0]
  return first ? `/article/${first.slug}` : ''
})

const heroStats = computed(() => {
  const artCount = Object.keys(translations.value).length
  const topicCount = (site.value?.groups || site.value?.navSections || []).length
  const stats = []
  if (artCount) stats.push({ value: String(artCount), label: ui.value.articlesWord })
  if (topicCount) stats.push({ value: String(topicCount), label: ui.value.topicsTitle })
  return stats.slice(0, 3)
})

const howSteps = computed(() => {
  if (Array.isArray(site.value?.howSteps) && site.value.howSteps.length) return site.value.howSteps
  const ru = lang.value === 'ru'
  return [
    { title: ru ? 'Исследование' : 'Research', text: ru ? 'Сначала собираем факты из авторитетных источников и проверяем их по двум и более источникам.' : 'First we gather facts from authoritative sources and verify them against two or more sources.' },
    { title: ru ? 'Структура' : 'Structure', text: ru ? 'Формируем план статьи, разделы, чек-листы и вопросы FAQ для полного раскрытия темы.' : 'We form an outline, sections, checklists and FAQ questions for full coverage.' },
    { title: ru ? 'Написание' : 'Writing', text: ru ? 'Пишем содержательный текст с конкретикой, примерами и пользой, без воды и заполнителей.' : 'We write substantive text with specifics, examples and value — no filler.' },
    { title: ru ? 'Проверка' : 'Review', text: ru ? 'Редакторская проверка, источники, тематичность и качество изображений перед публикацией.' : 'Editorial review, sources, topicality and image quality before publishing.' },
  ]
})

const checklist = computed(() => {
  // Render only when site provides a topic-specific checklist (no filler fallback)
  if (Array.isArray(site.value?.checklist) && site.value.checklist.length) return site.value.checklist
  return []
})

const homeFaq = computed(() => {
  if (Array.isArray(site.value?.homeFaq) && site.value.homeFaq.length) return site.value.homeFaq
  // Pull FAQ from featured articles
  const t = translations.value
  const first = featuredArticles.value[0]?.slug
  const art = first ? t[first] : null
  if (art?.faq?.length) return art.faq.slice(0, 4)
  return []
})

function categoryHref(topic) {
  const id = topic?.id || topic?.label || ''
  return '/category/' + encodeURIComponent(id)
}

function topicIcon(topic) {
  const icons = { code: '⌘', server: '▤', shield: '◈', globe: '◎', database: '▦', leaf: '❧', sun: '☀', paint: '◐', house: '⌂', car: '⚙', tool: '⚒', book: '▣', plane: '✈', building: '▥', design: '✎' }
  return icons[topic?.icon] || '◆'
}
</script>

<style scoped>
.home-hero { padding: 72px 0 48px; text-align: left; }
.hero-grid { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr); gap: 48px; align-items: center; }
.hero-grid--single { grid-template-columns: minmax(0, 780px); }
.hero-copy .home-text { margin-left: 0; color: var(--ds-muted); font-size: 18px; line-height: 1.7; }
.home-kicker { display: inline-flex; align-items: center; gap: 10px; font-size: 13px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ds-accent); }
.home-kicker::before { content: ''; width: 26px; height: 2px; background: var(--ds-accent); }
.home-title { font-family: var(--ds-display); font-size: clamp(34px, 5vw, 56px); line-height: 1.08; margin: 14px 0 16px; color: var(--ds-ink); }
.hero-actions { display: flex; gap: 12px; flex-wrap: wrap; margin-top: 24px; }
.home-button { display: inline-flex; align-items: center; gap: 8px; padding: 13px 24px; border-radius: var(--ds-radius); background: var(--ds-accent); color: #fff; font-weight: 600; font-size: 15px; text-decoration: none; border: 1px solid var(--ds-accent); transition: opacity .2s, transform .2s; }
.home-button:hover { opacity: .9; transform: translateY(-1px); }
.home-button--ghost { background: transparent; color: var(--ds-ink); border: 1px solid var(--ds-line); }
.home-button--ghost:hover { border-color: var(--ds-accent); color: var(--ds-accent); }
.hero-stats { display: flex; gap: 28px; list-style: none; padding: 0; margin: 28px 0 0; }
.hero-stats li { display: flex; flex-direction: column; gap: 4px; }
.hero-stats strong { font-family: var(--ds-display); font-size: 24px; color: var(--ds-ink); }
.hero-stats span { font-size: 12px; color: var(--ds-muted); text-transform: uppercase; letter-spacing: .08em; }
.hero-art img { width: 100%; height: auto; border-radius: var(--ds-radius-lg); box-shadow: var(--ds-shadow-lg); border: 1px solid var(--ds-line); }
.home-section { max-width: 1120px; margin: 0 auto; padding: 36px 20px; }
.section-heading { margin-bottom: 22px; }
.section-heading h2 { font-family: var(--ds-display); font-size: clamp(24px, 3vw, 34px); margin: 0; color: var(--ds-ink); }
.section-heading--row { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; }
.section-link { color: var(--ds-accent); font-weight: 600; font-size: 14px; white-space: nowrap; }
.topic-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; }
.topic-card { position: relative; display: flex; flex-direction: column; gap: 6px; padding: 22px; background: var(--ds-paper); border: 1px solid var(--ds-line); border-radius: var(--ds-radius); text-decoration: none; transition: transform .2s, box-shadow .2s, border-color .2s; }
.topic-card:hover { transform: translateY(-3px); border-color: var(--ds-accent); box-shadow: var(--ds-shadow); }
.topic-icon { font-size: 22px; color: var(--ds-accent); line-height: 1; }
.topic-card h3 { font-size: 17px; margin: 0; color: var(--ds-ink); }
.topic-card p { font-size: 13.5px; line-height: 1.55; color: var(--ds-muted); margin: 0; }
.topic-count { font-size: 12px; color: var(--ds-accent); font-weight: 600; }
.topic-arrow { margin-top: auto; color: var(--ds-accent); }
.feature-panel { display: flex; gap: 20px; align-items: flex-start; padding: 30px; border-left: 4px solid var(--ds-accent); border-radius: 0 var(--ds-radius-lg) var(--ds-radius-lg) 0; background: var(--ds-accent-soft); }
.feature-mark { color: var(--ds-accent); font-size: 18px; line-height: 1.5; }
.feature-panel h2 { font-family: var(--ds-display); font-size: 24px; margin: 0 0 10px; color: var(--ds-ink); }
.feature-panel p { margin: 0; color: var(--ds-ink); line-height: 1.7; }
.how-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
.how-card { padding: 24px; background: var(--ds-paper); border: 1px solid var(--ds-line); border-radius: var(--ds-radius); }
.how-num { font-family: var(--ds-mono); font-size: 13px; color: var(--ds-accent); font-weight: 700; margin-bottom: 8px; }
.how-card h3 { font-family: var(--ds-display); font-size: 18px; margin: 0 0 8px; color: var(--ds-ink); }
.how-card p { margin: 0; font-size: 14px; line-height: 1.6; color: var(--ds-muted); }
.article-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 18px; }
.article-card { padding: 0; overflow: hidden; background: var(--ds-paper); border: 1px solid var(--ds-line); border-radius: var(--ds-radius); }
.article-card-image-link { display: block; }
.article-card-image { margin: 0; border-radius: 0; height: 190px; width: 100%; object-fit: cover; }
.article-card-body { padding: 20px 22px 22px; }
.article-card-meta { font-size: 11px; text-transform: uppercase; letter-spacing: .1em; color: var(--ds-accent); font-weight: 700; }
.article-card-title { margin: 8px 0; font-size: 17px; color: var(--ds-ink); line-height: 1.35; }
.article-card-title a { color: inherit; }
.article-card-title a:hover { color: var(--ds-accent); }
.article-card-excerpt { margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: var(--ds-muted); }
.article-card-read { color: var(--ds-accent); font-weight: 600; font-size: 14px; }
.checklist-panel { display: grid; grid-template-columns: 1fr 1.3fr; gap: 32px; padding: 32px; background: var(--ds-paper); border: 1px solid var(--ds-line); border-radius: var(--ds-radius-lg); }
.checklist-kicker { display: inline-block; font-size: 12px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--ds-accent); margin-bottom: 10px; }
.checklist-head h2 { font-family: var(--ds-display); font-size: 24px; margin: 0 0 8px; color: var(--ds-ink); }
.checklist-head p { margin: 0; color: var(--ds-muted); line-height: 1.6; }
.checklist-list { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
.checklist-list li { position: relative; padding-left: 28px; font-size: 14px; line-height: 1.55; color: var(--ds-ink); }
.checklist-list li::before { content: '✓'; position: absolute; left: 0; top: 1px; color: var(--ds-accent); font-weight: 700; }
.faq-list { display: grid; gap: 10px; }
.faq-item { border: 1px solid var(--ds-line); border-radius: var(--ds-radius); padding: 16px 20px; background: var(--ds-paper); }
.faq-item summary { cursor: pointer; font-weight: 600; color: var(--ds-ink); font-size: 16px; }
.faq-item p { margin: 12px 0 0; color: var(--ds-muted); line-height: 1.65; }
.trust-panel { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
.trust-item { padding: 20px; background: var(--ds-paper); border: 1px solid var(--ds-line); border-radius: var(--ds-radius); }
.trust-item strong { display: block; font-family: var(--ds-display); font-size: 16px; color: var(--ds-ink); margin-bottom: 6px; }
.trust-item span { font-size: 13.5px; color: var(--ds-muted); line-height: 1.55; }
.home-note { padding: 28px 30px; border: 1px solid var(--ds-line); border-radius: var(--ds-radius-lg); background: var(--ds-paper); }
.home-note h2 { font-family: var(--ds-display); font-size: 22px; margin: 0 0 10px; color: var(--ds-ink); }
.home-note p { margin: 0; color: var(--ds-muted); line-height: 1.7; }
.cta-panel { text-align: center; padding: 44px 32px; background: var(--ds-accent-soft); border-radius: var(--ds-radius-lg); border: 1px solid var(--ds-line); }
.cta-panel h2 { font-family: var(--ds-display); font-size: 26px; margin: 0 0 10px; color: var(--ds-ink); }
.cta-panel p { margin: 0 0 20px; color: var(--ds-muted); line-height: 1.6; }
@media (max-width: 860px) {
  .hero-grid { grid-template-columns: 1fr; gap: 28px; }
  .home-hero { padding: 44px 0 24px; }
  .hero-art { order: -1; }
  .checklist-panel { grid-template-columns: 1fr; gap: 20px; }
  .hero-stats { flex-wrap: wrap; gap: 18px; }
}
</style>

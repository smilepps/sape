<template>
  <div class="bio-home">
    <!-- Hero: headline + specimen plate -->
    <section class="bio-hero">
      <div class="shell">
        <div class="bio-hero__grid">
          <div class="bio-hero__copy">
            <h1 class="bio-hero__title">{{ site?.heroTitle || site?.title }}</h1>
            <p class="bio-hero__deck">{{ site?.heroText }}</p>
            <div class="bio-hero__actions">
              <a v-if="leadHref" class="bio-action" :href="leadHref">
                <span>{{ copy.readLead }}</span>
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4" /></svg>
              </a>
              <a class="bio-action bio-action--quiet" href="/catalog">{{ ui.allArticles }}</a>
            </div>
          </div>

          <figure class="bio-plate">
            <div class="bio-plate__mat">
              <svg
                class="bio-plate__frame"
                viewBox="0 0 440 560"
                role="img"
                aria-labelledby="bio-plate-title bio-plate-desc"
              >
                <title id="bio-plate-title">{{ copy.caption }}</title>
                <desc id="bio-plate-desc">A labelled cross-section of a eukaryotic cell: membrane, cytoplasm, nucleus and mitochondria.</desc>
                <defs>
                  <pattern id="bio-cytoplasm-dots" width="13" height="13" patternUnits="userSpaceOnUse">
                    <circle cx="1.2" cy="1.2" r="0.75" fill="#e9e2d0" opacity="0.24" />
                  </pattern>
                  <clipPath id="bio-cell-clip">
                    <circle cx="220" cy="280" r="130" />
                  </clipPath>
                </defs>

                <rect width="440" height="560" fill="#16241d" />
                <rect x="18" y="18" width="404" height="524" fill="none" stroke="#e9e2d0" stroke-opacity="0.22" />

                <g fill="#e9e2d0" font-family="'IBM Plex Mono', monospace" font-size="8.5" letter-spacing="1.7">
                  <text x="34" y="47">FIG. 01</text>
                  <text x="406" y="47" text-anchor="end">CELL ANATOMY</text>
                </g>
                <line x1="34" y1="59" x2="406" y2="59" stroke="#e9e2d0" stroke-opacity="0.25" />

                <!-- cell -->
                <g clip-path="url(#bio-cell-clip)">
                  <circle cx="220" cy="280" r="130" fill="url(#bio-cytoplasm-dots)" />
                  <path d="M158 238c-17 32-18 74-2 106M282 238c17 32 18 74 2 106" fill="none" stroke="#e9e2d0" stroke-opacity="0.38" />
                  <path d="M166 226c-22 40-23 92-3 132M274 226c22 40 23 92 3 132" fill="none" stroke="#e9e2d0" stroke-opacity="0.22" stroke-dasharray="2 6" />

                  <!-- mitochondria -->
                  <g fill="none" stroke="#e9e2d0" stroke-opacity="0.72" stroke-width="1.2">
                    <g transform="rotate(-34 154 334)">
                      <ellipse cx="154" cy="334" rx="29" ry="11" />
                      <path d="M132 334c6-7 8 7 14 0s8 7 14 0 8 7 14 0" stroke-opacity="0.5" />
                    </g>
                    <g transform="rotate(29 294 326)">
                      <ellipse cx="294" cy="326" rx="28" ry="10.5" />
                      <path d="M274 326c5-6 7 6 12 0s7 6 12 0 7 6 12 0" stroke-opacity="0.5" />
                    </g>
                    <g transform="rotate(-16 270 210)">
                      <ellipse cx="270" cy="210" rx="23" ry="8.5" />
                      <path d="M254 210c4-5 6 5 10 0s6 5 10 0 6 5 10 0" stroke-opacity="0.5" />
                    </g>
                    <g transform="rotate(44 172 226)">
                      <ellipse cx="172" cy="226" rx="21" ry="8" />
                      <path d="M158 226c4-5 5 5 9 0s5 5 9 0 5 5 9 0" stroke-opacity="0.5" />
                    </g>
                  </g>

                  <!-- vesicles -->
                  <g fill="none" stroke="#e9e2d0" stroke-opacity="0.55">
                    <circle cx="296" cy="236" r="5.5" />
                    <circle cx="308" cy="250" r="3" />
                    <circle cx="144" cy="276" r="4" />
                    <circle cx="286" cy="362" r="4.5" />
                  </g>

                  <!-- nucleus -->
                  <circle cx="220" cy="280" r="53" fill="#b3502f" />
                  <circle cx="220" cy="280" r="53" fill="none" stroke="#e9e2d0" stroke-width="1.1" />
                  <circle cx="220" cy="280" r="14" fill="#e9e2d0" fill-opacity="0.9" />
                  <path d="M198 258c12 9 5 25 18 31s20-11 31-3" fill="none" stroke="#e9e2d0" stroke-opacity="0.5" stroke-width="1.4" />
                  <path d="M208 298c9-7 18 6 27-1" fill="none" stroke="#e9e2d0" stroke-opacity="0.38" stroke-width="1.2" />

                  <!-- membrane ticks -->
                  <g stroke="#e9e2d0" stroke-opacity="0.42" stroke-width="1">
                    <path d="M220 150v-7M220 417v-7M90 280h-7M357 280h-7" />
                    <path d="M128 188l-5-5M312 372l5 5M312 188l5-5M128 372l-5 5" />
                  </g>
                </g>

                <circle cx="220" cy="280" r="130" fill="none" stroke="#e9e2d0" stroke-width="1.2" stroke-opacity="0.85" />
                <circle class="bio-plate__orbit" cx="220" cy="280" r="120" fill="none" stroke="#e9e2d0" stroke-width="1" stroke-opacity="0.32" stroke-dasharray="1.5 8" />

                <!-- leader lines -->
                <g fill="none" stroke="#e9e2d0" stroke-opacity="0.45" stroke-width="1">
                  <path d="M220 227V176h-78" />
                  <path d="M350 280h36v-54" />
                  <path d="M154 345v42h-38" />
                  <path d="M292 337l34 49h42" />
                </g>

                <g fill="#e9e2d0" font-family="'IBM Plex Mono', monospace" font-size="8" letter-spacing="1.2">
                  <text x="34" y="173">NUCLEUS</text>
                  <text x="406" y="219" text-anchor="end">CELL MEMBRANE</text>
                  <text x="34" y="390">MITOCHONDRION</text>
                  <text x="406" y="390" text-anchor="end">CYTOPLASM</text>
                </g>

                <!-- scale -->
                <g stroke="#e9e2d0" stroke-opacity="0.55">
                  <line x1="34" y1="506" x2="134" y2="506" />
                  <line x1="34" y1="502" x2="34" y2="510" />
                  <line x1="134" y1="502" x2="134" y2="510" />
                </g>
                <g fill="#e9e2d0" font-family="'IBM Plex Mono', monospace" font-size="8" letter-spacing="1.2">
                  <text x="34" y="497" opacity="0.7">10 µm</text>
                  <text x="406" y="506" text-anchor="end" opacity="0.55">BIO / PLATE 01</text>
                </g>
              </svg>
            </div>
            <figcaption class="bio-plate__caption">
              <span>FIG. 01</span>
              <span>{{ copy.caption }}</span>
            </figcaption>
          </figure>
        </div>

        <!-- Contents -->
        <div v-if="leadArticles.length" class="bio-contents">
          <div class="bio-contents__head">
            <h2>{{ copy.contents }}</h2>
            <span>{{ issueLabel }}</span>
          </div>
          <ol class="bio-contents__list">
            <li v-for="(article, i) in leadArticles" :key="article.slug">
              <a :href="`/article/${article.slug}`">
                <span class="bio-contents__num">{{ String(i + 1).padStart(2, '0') }}</span>
                <span class="bio-contents__body">
                  <span class="bio-contents__meta">{{ article.categoryLabel }}</span>
                  <span class="bio-contents__title">{{ article.title }}</span>
                </span>
                <svg class="bio-contents__arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4" /></svg>
              </a>
            </li>
          </ol>
        </div>
      </div>
    </section>

    <!-- Research fields -->
    <section v-if="blockOn('topics') && topics.length" class="bio-section bio-fields">
      <div class="shell">
        <header class="bio-section__head">
          <h2>{{ site?.topicsTitle || ui.topicsTitle }}</h2>
          <span class="bio-section__meta">{{ topics.length }} {{ copy.fieldsWord }}</span>
        </header>
        <div class="bio-field-list">
          <a
            v-for="topic in topics"
            :key="topic.id || topic.label"
            class="bio-field"
            :href="categoryHref(topic)"
          >
            <span class="bio-field__name">{{ topic.label }}</span>
            <span class="bio-field__latest">{{ latestFor(topic)?.title || '—' }}</span>
            <span class="bio-field__count">{{ topicCount(topic) }} {{ copy.articlesWord }}</span>
            <svg class="bio-field__arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4" /></svg>
          </a>
        </div>
      </div>
    </section>

    <!-- Editorial principle -->
    <section v-if="blockOn('feature') && site?.featureText" class="bio-principle">
      <div class="shell bio-principle__inner">
        <blockquote class="bio-principle__quote">
          <p>{{ site.featureText }}</p>
          <footer>
            <span class="bio-principle__rule" aria-hidden="true"></span>
            <span>{{ site.featureTitle || ui.featureTitle }}</span>
          </footer>
        </blockquote>
      </div>
    </section>

    <!-- More articles -->
    <section v-if="blockOn('articles') && latestArticles.length" class="bio-section bio-latest">
      <div class="shell">
        <header class="bio-section__head bio-section__head--row">
          <h2>{{ ui.articlesTitle }}</h2>
          <a class="bio-textlink" href="/catalog">{{ ui.allArticles }} <span aria-hidden="true">→</span></a>
        </header>
        <div class="bio-latest__grid">
          <article v-for="article in latestArticles" :key="article.slug" class="bio-entry">
            <div class="bio-entry__meta">
              <span class="bio-entry__category">{{ article.categoryLabel }}</span>
              <span v-if="article.datePublished">{{ displayDate(article.datePublished) }}</span>
            </div>
            <h3><a :href="`/article/${article.slug}`">{{ article.title }}</a></h3>
            <p>{{ article.excerpt }}</p>
            <a class="bio-entry__link" :href="`/article/${article.slug}`">{{ ui.readMore }} <span aria-hidden="true">→</span></a>
          </article>
        </div>
      </div>
    </section>

    <!-- FAQ -->
    <section v-if="blockOn('faq') && faq.length" class="bio-section bio-faq">
      <div class="shell bio-faq__grid">
        <header class="bio-faq__head">
          <h2>{{ ui.faqTitle }}</h2>
          <p>{{ copy.faqNote }}</p>
        </header>
        <div class="bio-faq__list">
          <details v-for="(item, i) in faq" :key="i" class="bio-faq__item">
            <summary>
              <span>{{ item.question }}</span>
              <span class="bio-faq__icon" aria-hidden="true"></span>
            </summary>
            <p>{{ item.answer }}</p>
          </details>
        </div>
      </div>
    </section>

    <!-- Accuracy note + signature -->
    <section v-if="blockOn('note') && (site?.noteTitle || site?.noteText)" class="bio-section bio-note">
      <div class="shell">
        <div class="bio-note__inner">
          <div class="bio-note__body">
            <h2>{{ site.noteTitle || ui.noteTitle }}</h2>
            <p>{{ site.noteText }}</p>
          </div>
          <div v-if="site?.author" class="bio-note__signature">
            <span class="bio-note__label">{{ copy.reviewedBy }}</span>
            <span class="bio-note__name">{{ site.author.name }}</span>
            <span class="bio-note__role">{{ site.author.role }}</span>
          </div>
        </div>
      </div>
    </section>

    <SapeBlock :site="site" position="home-after-feature" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useNuxtApp } from '#app'
import { useUi } from '@/composables/useUi'
import SapeBlock from '@/components/SapeBlock.vue'

const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)
const { ui } = useUi()

const lang = computed(() => site.value?.lang || 'en')

const COPY = {
  en: {
    contents: 'In this issue', caption: 'Eukaryotic cell: the unit of replacement',
    readLead: 'Read the lead story', reviewedBy: 'Reviewed by',
    articlesWord: 'articles', fieldsWord: 'fields',
    faqNote: 'Short answers to the questions readers ask most often about this field.',
  },
  ru: {
    contents: 'В этом выпуске', caption: 'Эукариотическая клетка: единица замещения',
    readLead: 'Читать главный материал', reviewedBy: 'Проверено',
    articlesWord: 'статей', fieldsWord: 'областей',
    faqNote: 'Короткие ответы на вопросы, которые чаще всего задают об этой области.',
  },
  es: {
    contents: 'En este número', caption: 'Célula eucariota: la unidad de reemplazo',
    readLead: 'Leer el reportaje principal', reviewedBy: 'Revisado por',
    articlesWord: 'artículos', fieldsWord: 'campos',
    faqNote: 'Respuestas breves a las preguntas más habituales sobre este campo.',
  },
  de: {
    contents: 'In dieser Ausgabe', caption: 'Eukaryotische Zelle: die Einheit des Ersatzes',
    readLead: 'Den Hauptbeitrag lesen', reviewedBy: 'Geprüft von',
    articlesWord: 'Beiträge', fieldsWord: 'Felder',
    faqNote: 'Kurze Antworten auf die häufigsten Fragen zu diesem Feld.',
  },
  fr: {
    contents: 'Dans ce numéro', caption: 'Cellule eucaryote : l’unité du remplacement',
    readLead: 'Lire l’article principal', reviewedBy: 'Vérifié par',
    articlesWord: 'articles', fieldsWord: 'domaines',
    faqNote: 'Des réponses courtes aux questions les plus fréquentes sur ce domaine.',
  },
  ja: {
    contents: '今号の内容', caption: '真核細胞：置き換えの単位',
    readLead: 'メイン記事を読む', reviewedBy: '監修',
    articlesWord: '記事', fieldsWord: '分野',
    faqNote: 'この分野についてよく寄せられる質問への短い回答。',
  },
  zh: {
    contents: '本期内容', caption: '真核细胞：替换的基本单位',
    readLead: '阅读主打文章', reviewedBy: '审阅',
    articlesWord: '篇文章', fieldsWord: '领域',
    faqNote: '关于这一领域常见问题的简短回答。',
  },
  pt: {
    contents: 'Nesta edição', caption: 'Célula eucariótica: a unidade de substituição',
    readLead: 'Ler o artigo principal', reviewedBy: 'Revisado por',
    articlesWord: 'artigos', fieldsWord: 'áreas',
    faqNote: 'Respostas curtas às perguntas mais frequentes sobre esta área.',
  },
  uk: {
    contents: 'У цьому випуску', caption: 'Еукаріотична клітина: одиниця заміщення',
    readLead: 'Читати головний матеріал', reviewedBy: 'Перевірено',
    articlesWord: 'статей', fieldsWord: 'напрямів',
    faqNote: 'Короткі відповіді на найпоширеніші запитання про цей напрям.',
  },
  it: {
    contents: 'In questo numero', caption: 'Cellula eucariote: l’unità della sostituzione',
    readLead: 'Leggi l’articolo principale', reviewedBy: 'Revisionato da',
    articlesWord: 'articoli', fieldsWord: 'ambiti',
    faqNote: 'Risposte brevi alle domande più frequenti su questo ambito.',
  },
  ko: {
    contents: '이번 호', caption: '진핵세포: 교체의 단위',
    readLead: '주요 기사 읽기', reviewedBy: '검토',
    articlesWord: '개', fieldsWord: '분야',
    faqNote: '이 분야에 대해 가장 자주 묻는 질문에 대한 짧은 답변.',
  },
  pl: {
    contents: 'W tym numerze', caption: 'Komórka eukariotyczna: jednostka wymiany',
    readLead: 'Czytaj artykuł główny', reviewedBy: 'Sprawdził(a)',
    articlesWord: 'artykułów', fieldsWord: 'dziedzin',
    faqNote: 'Krótkie odpowiedzi na najczęstsze pytania dotyczące tej dziedziny.',
  },
  cs: {
    contents: 'V tomto čísle', caption: 'Eukaryotická buňka: jednotka nahrazení',
    readLead: 'Číst hlavní článek', reviewedBy: 'Ověřil(a)',
    articlesWord: 'článků', fieldsWord: 'oborů',
    faqNote: 'Krátké odpovědi na nejčastější otázky k tomuto oboru.',
  },
  fa: {
    contents: 'در این شماره', caption: 'یاخته یوکاریوتی: واحد جایگزینی',
    readLead: 'خواندن مقاله اصلی', reviewedBy: 'بازبینی توسط',
    articlesWord: 'مقاله', fieldsWord: 'حوزه',
    faqNote: 'پاسخ‌های کوتاه به پرسش‌های رایج درباره این حوزه.',
  },
  bn: {
    contents: 'এই সংখ্যায়', caption: 'ইউক্যারিওটিক কোষ: প্রতিস্থাপনের একক',
    readLead: 'প্রধান নিবন্ধ পড়ুন', reviewedBy: 'পর্যালোচনা',
    articlesWord: 'নিবন্ধ', fieldsWord: 'ক্ষেত্র',
    faqNote: 'এই ক্ষেত্র সম্পর্কে সবচেয়ে সাধারণ প্রশ্নের সংক্ষিপ্ত উত্তর।',
  },
  'zh-hk': {
    contents: '本期內容', caption: '真核細胞：替換的基本單位',
    readLead: '閱讀主打文章', reviewedBy: '審閱',
    articlesWord: '篇文章', fieldsWord: '領域',
    faqNote: '關於這一領域常見問題的簡短回答。',
  },
}

const copy = computed(() => COPY[lang.value] || COPY.en)

const DEFAULT_BLOCKS = ['hero', 'topics', 'feature', 'articles', 'faq', 'note']
const blocks = computed(() => {
  const configured = site.value?.homeBlocks
  return Array.isArray(configured) && configured.length ? configured : DEFAULT_BLOCKS
})

function blockOn(name) {
  return blocks.value.includes(name)
}

const translations = computed(() => site.value?.articleTranslations || {})

const featured = computed(() => {
  const dictionary = translations.value
  const configured = Array.isArray(site.value?.featuredArticles) ? site.value.featuredArticles : []
  const slugs = (configured.length ? configured : Object.keys(dictionary))
    .filter((slug) => dictionary[slug] && dictionary[slug].hidden !== true)

  const articles = slugs.map((slug) => {
    const article = dictionary[slug] || {}
    return {
      slug,
      title: article.title || slug,
      excerpt: article.excerpt || '',
      category: article.category || article.topic || '',
      categoryLabel: article.categoryLabel || article.topicLabel || '',
      datePublished: article.datePublished || '',
    }
  })

  if (!configured.length) {
    articles.sort((a, b) => String(b.datePublished).localeCompare(String(a.datePublished)))
  }
  return articles
})

const leadArticles = computed(() => featured.value.slice(0, 3))
const latestArticles = computed(() => (featured.value.length > 3 ? featured.value.slice(3, 9) : []))
const leadHref = computed(() => (leadArticles.value[0] ? `/article/${leadArticles.value[0].slug}` : ''))

const issueLabel = computed(() => {
  const value = leadArticles.value[0]?.datePublished
  const date = value ? new Date(`${value}T00:00:00`) : new Date()
  if (Number.isNaN(date.getTime())) return 'BIO'

  return `BIO / ${String(date.getMonth() + 1).padStart(2, '0')} · ${date.getFullYear()}`
})

const topics = computed(() => {
  const groups = site.value?.groups || site.value?.navSections || []
  return groups.slice(0, 6)
})

function categoryHref(topic) {
  const id = topic?.id || topic?.label || ''
  return '/category/' + encodeURIComponent(id)
}

function topicKeys(topic) {
  return [topic?.id, topic?.label]
    .filter(Boolean)
    .map((value) => String(value).trim().toLowerCase())
}

function articleMatchesTopic(article, topic) {
  const keys = topicKeys(topic)
  if (!keys.length) return false

  return [article?.category, article?.topic, article?.group, article?.categoryLabel, article?.topicLabel]
    .filter(Boolean)
    .some((value) => keys.includes(String(value).trim().toLowerCase()))
}

function topicCount(topic) {
  return Object.values(translations.value).filter((article) => {
    if (article?.hidden === true) return false
    return articleMatchesTopic(article, topic)
  }).length
}

function latestFor(topic) {
  return featured.value.find((article) => articleMatchesTopic(article, topic)) || null
}

function displayDate(value) {
  return String(value || '').replace(/-/g, '.')
}

const faq = computed(() => {
  const first = leadArticles.value[0]
  if (!first) return []
  const article = translations.value[first.slug]
  return Array.isArray(article?.faq) ? article.faq.slice(0, 4) : []
})
</script>

<style scoped>
.bio-home {
  background: var(--ds-bg);
  color: var(--ds-ink);
}

/* ---------- Hero ---------- */

.bio-hero {
  padding: clamp(36px, 6vw, 72px) 0 0;
}

.bio-hero__grid {
  display: grid;
  grid-template-columns: minmax(0, 1.12fr) minmax(0, 0.88fr);
  gap: clamp(36px, 6vw, 92px);
  align-items: center;
  padding-bottom: clamp(44px, 6vw, 76px);
}

.bio-hero__title {
  max-width: 15ch;
  margin: 0 0 26px;
  font-family: var(--ds-display);
  font-size: clamp(44px, 5.4vw, 76px);
  font-weight: 400;
  line-height: 1;
  letter-spacing: -0.03em;
  text-wrap: balance;
}

.bio-hero__deck {
  max-width: 47ch;
  margin: 0;
  color: var(--ds-muted);
  font-size: 19px;
  line-height: 1.6;
}

.bio-hero__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px 24px;
  margin-top: 34px;
}

.bio-action {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 13px 18px;
  border-radius: 2px;
  background: var(--ds-accent);
  color: var(--ds-paper);
  font-family: var(--ds-mono);
  font-size: 10.5px;
  font-weight: 500;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  transition: background-color 0.18s ease, color 0.18s ease;
}

.bio-action svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.4;
}

.bio-action:hover {
  background: var(--ds-ink);
  color: var(--ds-bg);
}

.bio-action--quiet {
  padding: 4px 0;
  background: transparent;
  color: var(--ds-ink);
  border-bottom: 1px solid var(--ds-line);
}

.bio-action--quiet:hover {
  background: transparent;
  color: var(--ds-accent);
  border-bottom-color: var(--ds-accent);
}

.bio-plate {
  width: 100%;
  max-width: 430px;
  margin: 0;
  justify-self: end;
}

.bio-plate__mat {
  padding: 9px;
  background: var(--ds-paper);
  border: 1px solid var(--ds-line);
}

.bio-plate__frame {
  display: block;
  width: 100%;
  height: auto;
}

.bio-plate__orbit {
  transform-box: view-box;
  transform-origin: 220px 280px;
  animation: bio-orbit 90s linear infinite;
}

@keyframes bio-orbit {
  to {
    transform: rotate(360deg);
  }
}

.bio-plate__caption {
  display: flex;
  gap: 12px;
  padding-top: 10px;
  color: var(--ds-muted);
  font-family: var(--ds-mono);
  font-size: 9.5px;
  letter-spacing: 0.07em;
  line-height: 1.45;
  text-transform: uppercase;
}

.bio-plate__caption span:first-child {
  flex: none;
  color: var(--ds-accent);
}

/* ---------- Contents ---------- */

.bio-contents {
  padding: 18px 0 0;
  border-top: 1px solid var(--ds-line);
}

.bio-contents__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 20px;
  padding-bottom: 4px;
}

.bio-contents__head h2 {
  margin: 0;
  color: var(--ds-muted);
  font-family: var(--ds-mono);
  font-size: 10.5px;
  font-weight: 400;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.bio-contents__head span {
  color: var(--ds-muted);
  font-family: var(--ds-mono);
  font-size: 9.5px;
  letter-spacing: 0.08em;
}

.bio-contents__list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.bio-contents__list li {
  border-top: 1px solid var(--ds-line);
}

.bio-contents__list a {
  display: grid;
  grid-template-columns: 46px minmax(0, 1fr) 26px;
  gap: 20px;
  align-items: center;
  padding: 15px 0;
  color: var(--ds-ink);
}

.bio-contents__num {
  color: var(--ds-muted);
  font-family: var(--ds-mono);
  font-size: 10.5px;
  letter-spacing: 0.06em;
}

.bio-contents__body {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.bio-contents__meta {
  color: var(--ds-accent);
  font-family: var(--ds-mono);
  font-size: 9.5px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.bio-contents__title {
  font-family: var(--ds-display);
  font-size: 21px;
  line-height: 1.2;
  letter-spacing: -0.015em;
  transition: color 0.18s ease;
}

.bio-contents__arrow {
  width: 16px;
  height: 16px;
  justify-self: end;
  fill: none;
  stroke: var(--ds-muted);
  stroke-width: 1.3;
  transition: transform 0.2s ease, stroke 0.18s ease;
}

.bio-contents__list a:hover .bio-contents__title {
  color: var(--ds-accent);
}

.bio-contents__list a:hover .bio-contents__arrow {
  stroke: var(--ds-accent);
  transform: translateX(4px);
}

/* ---------- Sections ---------- */

.bio-section {
  padding: clamp(56px, 8vw, 92px) 0;
}

.bio-section__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  padding-top: 18px;
  border-top: 1px solid var(--ds-line);
}

.bio-section__head h2 {
  margin: 0;
  font-family: var(--ds-display);
  font-size: clamp(34px, 4.4vw, 52px);
  font-weight: 400;
  line-height: 1.03;
  letter-spacing: -0.025em;
}

.bio-section__head--row {
  align-items: baseline;
}

.bio-section__meta {
  flex: none;
  color: var(--ds-muted);
  font-family: var(--ds-mono);
  font-size: 10px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.bio-textlink {
  flex: none;
  padding-bottom: 4px;
  border-bottom: 1px solid var(--ds-line);
  color: var(--ds-ink);
  font-family: var(--ds-mono);
  font-size: 10.5px;
  letter-spacing: 0.07em;
  text-transform: uppercase;
}

.bio-textlink:hover {
  color: var(--ds-accent);
  border-bottom-color: var(--ds-accent);
}

/* ---------- Fields ---------- */

.bio-field-list {
  margin-top: 18px;
}

.bio-field {
  display: grid;
  grid-template-columns: minmax(180px, 0.8fr) minmax(0, 1.55fr) auto 24px;
  gap: 24px;
  align-items: baseline;
  padding: 20px 14px;
  margin: 0 -14px;
  border-top: 1px solid var(--ds-line);
  color: var(--ds-ink);
  transition: background-color 0.18s ease;
}

.bio-field:last-child {
  border-bottom: 1px solid var(--ds-line);
}

.bio-field:hover {
  background: var(--ds-accent-soft);
}

.bio-field__name {
  font-family: var(--ds-display);
  font-size: clamp(21px, 2.3vw, 27px);
  line-height: 1.15;
  letter-spacing: -0.02em;
  transition: color 0.18s ease;
}

.bio-field:hover .bio-field__name {
  color: var(--ds-accent);
}

.bio-field__latest {
  overflow: hidden;
  color: var(--ds-muted);
  font-size: 14px;
  line-height: 1.45;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.bio-field__count {
  color: var(--ds-muted);
  font-family: var(--ds-mono);
  font-size: 9.5px;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  white-space: nowrap;
}

.bio-field__arrow {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: var(--ds-muted);
  stroke-width: 1.3;
  transition: transform 0.2s ease, stroke 0.18s ease;
}

.bio-field:hover .bio-field__arrow {
  stroke: var(--ds-accent);
  transform: translateX(4px);
}

/* ---------- Principle ---------- */

.bio-principle {
  margin-top: clamp(16px, 3vw, 36px);
  padding: clamp(58px, 8vw, 100px) 0;
  background: #14221b;
  color: #e9e2d0;
}

.bio-principle__inner {
  max-width: 1020px;
}

.bio-principle__quote {
  margin: 0;
}

.bio-principle__quote p {
  max-width: 20ch;
  margin: 0;
  font-family: var(--ds-display);
  font-size: clamp(34px, 4.6vw, 58px);
  font-weight: 400;
  line-height: 1.1;
  letter-spacing: -0.025em;
  text-wrap: balance;
}

.bio-principle__quote footer {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 34px;
  color: #a9b5aa;
  font-family: var(--ds-mono);
  font-size: 10px;
  letter-spacing: 0.09em;
  text-transform: uppercase;
}

.bio-principle__rule {
  display: block;
  width: 42px;
  height: 1px;
  background: #d97a55;
}

/* ---------- Latest ---------- */

.bio-latest__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 56px;
  margin-top: 10px;
}

.bio-entry {
  padding: 26px 0 30px;
  border-top: 1px solid var(--ds-line);
}

.bio-entry__meta {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 10px;
  color: var(--ds-muted);
  font-family: var(--ds-mono);
  font-size: 9.5px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.bio-entry__category {
  color: var(--ds-accent);
}

.bio-entry h3 {
  margin: 0 0 10px;
  font-family: var(--ds-display);
  font-size: clamp(23px, 2.5vw, 28px);
  font-weight: 500;
  line-height: 1.14;
  letter-spacing: -0.02em;
}

.bio-entry h3 a:hover {
  color: var(--ds-accent);
}

.bio-entry p {
  max-width: 60ch;
  margin: 0 0 16px;
  color: var(--ds-muted);
  font-size: 15px;
  line-height: 1.6;
}

.bio-entry__link {
  color: var(--ds-ink);
  font-family: var(--ds-mono);
  font-size: 10px;
  letter-spacing: 0.07em;
  text-transform: uppercase;
}

.bio-entry__link span {
  display: inline-block;
  transition: transform 0.2s ease;
}

.bio-entry__link:hover {
  color: var(--ds-accent);
}

.bio-entry__link:hover span {
  transform: translateX(4px);
}

/* ---------- FAQ ---------- */

.bio-faq__grid {
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.4fr);
  gap: 48px 72px;
  align-items: start;
}

.bio-faq__head h2 {
  max-width: 12ch;
  margin: 0 0 18px;
  font-family: var(--ds-display);
  font-size: clamp(34px, 4.4vw, 52px);
  font-weight: 400;
  line-height: 1.03;
  letter-spacing: -0.025em;
}

.bio-faq__head p {
  max-width: 34ch;
  margin: 0;
  color: var(--ds-muted);
  font-size: 15px;
  line-height: 1.6;
}

.bio-faq__list {
  border-top: 1px solid var(--ds-line);
}

.bio-faq__item {
  border-bottom: 1px solid var(--ds-line);
}

.bio-faq__item summary {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 24px;
  padding: 20px 0;
  cursor: pointer;
  list-style: none;
  font-family: var(--ds-display);
  font-size: 21px;
  line-height: 1.3;
}

.bio-faq__item summary::-webkit-details-marker {
  display: none;
}

.bio-faq__icon {
  position: relative;
  flex: none;
  width: 14px;
  height: 14px;
  align-self: center;
}

.bio-faq__icon::before,
.bio-faq__icon::after {
  content: "";
  position: absolute;
  top: 50%;
  left: 0;
  width: 14px;
  height: 1px;
  background: var(--ds-accent);
  transition: transform 0.2s ease, opacity 0.2s ease;
}

.bio-faq__icon::after {
  transform: rotate(90deg);
}

.bio-faq__item[open] .bio-faq__icon::after {
  transform: rotate(0deg);
  opacity: 0;
}

.bio-faq__item > p {
  max-width: 62ch;
  margin: 0;
  padding: 0 34px 22px 0;
  color: var(--ds-muted);
  font-size: 16px;
  line-height: 1.65;
}

/* ---------- Note ---------- */

.bio-note {
  padding-top: 0;
  padding-bottom: clamp(56px, 8vw, 92px);
}

.bio-note__inner {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 0.7fr);
  gap: 40px 56px;
  padding: clamp(28px, 4vw, 46px);
  background: var(--ds-accent-soft);
  border: 1px solid var(--ds-line);
}

.bio-note__body h2 {
  margin: 0 0 12px;
  font-family: var(--ds-display);
  font-size: clamp(27px, 3vw, 34px);
  font-weight: 500;
  line-height: 1.1;
}

.bio-note__body p {
  max-width: 62ch;
  margin: 0;
  color: var(--ds-ink);
  font-size: 16px;
  line-height: 1.65;
}

.bio-note__signature {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-top: 14px;
  border-top: 1px solid var(--ds-line);
}

.bio-note__label {
  color: var(--ds-muted);
  font-family: var(--ds-mono);
  font-size: 9.5px;
  letter-spacing: 0.09em;
  text-transform: uppercase;
}

.bio-note__name {
  font-family: var(--ds-display);
  font-size: 21px;
  line-height: 1.2;
}

.bio-note__role {
  color: var(--ds-muted);
  font-family: var(--ds-mono);
  font-size: 9.5px;
  letter-spacing: 0.07em;
  text-transform: uppercase;
}

/* ---------- Responsive ---------- */

@media (max-width: 1040px) {
  .bio-hero__grid {
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
    gap: 40px;
  }

  .bio-field {
    grid-template-columns: minmax(160px, 0.8fr) minmax(0, 1.2fr) auto 20px;
    gap: 18px;
  }
}

@media (max-width: 860px) {
  .bio-hero__grid {
    grid-template-columns: 1fr;
  }

  .bio-hero__title {
    max-width: 16ch;
  }

  .bio-plate {
    max-width: 400px;
    justify-self: start;
  }

  .bio-field {
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      "name arrow"
      "latest latest"
      "count count";
    gap: 6px 18px;
    padding: 18px 0;
    margin: 0;
  }

  .bio-field__name {
    grid-area: name;
  }

  .bio-field__latest {
    grid-area: latest;
    white-space: normal;
  }

  .bio-field__count {
    grid-area: count;
    margin-top: 2px;
  }

  .bio-field__arrow {
    grid-area: arrow;
    align-self: center;
  }

  .bio-latest__grid {
    grid-template-columns: 1fr;
    column-gap: 0;
  }

  .bio-faq__grid {
    grid-template-columns: 1fr;
    gap: 28px;
  }

  .bio-faq__head h2 {
    max-width: 18ch;
  }

  .bio-note__inner {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .bio-hero__title {
    font-size: clamp(41px, 12.5vw, 56px);
    max-width: 15ch;
  }

  .bio-hero__deck {
    font-size: 17px;
  }

  .bio-hero__actions {
    align-items: flex-start;
    flex-direction: column;
  }

  .bio-contents__list a {
    grid-template-columns: 34px minmax(0, 1fr) 20px;
    gap: 12px;
  }

  .bio-contents__title {
    font-size: 18px;
  }

  .bio-section__head {
    align-items: flex-start;
    flex-direction: column;
    gap: 8px;
  }

  .bio-section__head--row {
    flex-direction: row;
    align-items: baseline;
    gap: 16px;
  }

  .bio-principle__quote p {
    max-width: none;
  }

  .bio-plate {
    max-width: none;
  }
}
</style>

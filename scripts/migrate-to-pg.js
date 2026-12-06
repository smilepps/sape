/**
 * Миграция контента SAPE (content/sites/*) в PostgreSQL (вариант Б).
 *
 * Запуск: node scripts/migrate-to-pg.js
 * DATABASE_URL по умолчанию: postgresql://sape:sape@127.0.0.1:5433/sape
 *
 * Нормализация:
 *  - paragraphы -> paragraphs, лишний answer отбрасывается;
 *  - list -> article_section_items;
 *  - source.name -> source.title (title/name взаимоисключающие);
 *  - author дедуплицируется по кортежу (name, role, bio);
 *  - internalLinks -> article_links (anchor ?? title);
 *  - review-статья создаётся из ru-записи словаря (базы нет), 15 публикаций.
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SITES_DIR = join(ROOT, 'content', 'sites')
const DATABASE_URL = process.env.DATABASE_URL
  || 'postgresql://sape:sape@127.0.0.1:5433/sape'

const SUPPORTED_LANGS = ['en', 'ru', 'es', 'de', 'fr', 'zh', 'ja', 'uk', 'ko', 'pt', 'bn', 'it', 'fa', 'cs', 'zh-hk', 'pl']

function normalizeHost(host = '') {
  return String(host).split(':')[0].trim().toLowerCase()
}
function isRussianOnlyHost(host = '') {
  const h = normalizeHost(host)
  return h.endsWith('.ru') || h.endsWith('.xn--p1ai')
}
function isRussianDefaultHost(host = '') {
  const h = normalizeHost(host)
  return isRussianOnlyHost(h) || h === 'bio.localhost' || h === 'dwsads.localhost'
}
function defaultLangForHost(host = '') {
  return isRussianDefaultHost(host) ? 'ru' : 'en'
}
function readJson(p) {
  try { return JSON.parse(readFileSync(p, 'utf8')) } catch { return null }
}

// --- Загрузка данных --------------------------------------------------------
const siteDirs = readdirSync(SITES_DIR).filter((d) => existsSync(join(SITES_DIR, d, 'site.json')))
const sites = siteDirs.map((host) => ({ host, defaultLang: defaultLangForHost(host) }))

const siteData = new Map() // host -> { baseArticles: [{file, obj}], dicts: Map<lang, obj> }
for (const { host } of sites) {
  const dir = join(SITES_DIR, host)
  const articlesDir = join(dir, 'articles')
  const baseArticles = existsSync(articlesDir)
    ? readdirSync(articlesDir).filter((f) => f.endsWith('.json')).map((file) => ({ file, obj: readJson(join(articlesDir, file)) })).filter((x) => x.obj?.slug)
    : []
  const dicts = new Map()
  const i18nDir = join(dir, 'i18n')
  if (existsSync(i18nDir)) {
    for (const f of readdirSync(i18nDir).filter((f) => f.endsWith('.json'))) {
      const lang = f.replace(/\.json$/, '')
      if (SUPPORTED_LANGS.includes(lang)) dicts.set(lang, readJson(join(i18nDir, f)) || {})
    }
  }
  siteData.set(host, { baseArticles, dicts })
}

// --- Нормализация вспомогательных структур ----------------------------------
function normalizeSections(sections) {
  if (!Array.isArray(sections)) return []
  return sections.map((s) => ({
    heading: s?.heading ?? null,
    note: s?.note ?? null,
    paragraphs: Array.isArray(s?.paragraphs) ? s.paragraphs : (Array.isArray(s?.paragraphы) ? s.paragraphы : []),
    list: Array.isArray(s?.list) ? s.list : [],
  }))
}
function normalizeSources(sources) {
  if (!Array.isArray(sources)) return []
  return sources.map((s) => {
    if (typeof s === 'string') return { url: s, title: null }
    return { url: s?.url ?? null, title: s?.title ?? s?.name ?? null }
  }).filter((s) => s.url)
}
function normalizeLinks(links) {
  if (!Array.isArray(links)) return []
  return links.map((l) => ({ href: l?.href ?? '', anchor: l?.anchor ?? l?.title ?? null, title: l?.title ?? null })).filter((l) => l.href)
}
function normalizeFaq(faq) {
  if (!Array.isArray(faq)) return []
  return faq.map((f) => ({ question: String(f?.question ?? f?.q ?? '').trim(), answer: String(f?.answer ?? f?.a ?? '').trim() }))
    .filter((f) => f.question && f.answer)
}

// --- Построение записей -----------------------------------------------------
const authorIds = new Map() // "name|role|bio" -> id
let authorSeq = 0
function authorKey(a) {
  if (!a || typeof a !== 'object') return null
  const name = a.name ?? null, role = a.role ?? null, bio = a.bio ?? null
  if (name === null && role === null && bio === null) return null
  return JSON.stringify([name, role, bio])
}

const topicIds = new Map()
let topicSeq = 0
function topicId(slug) {
  if (!slug) return null
  if (!topicIds.has(slug)) topicIds.set(slug, ++topicSeq)
  return topicIds.get(slug)
}

const articles = []      // {slug, topicId, authorKey, type, category, categoryLabel, topicLabel, grp, hidden, imageUrl, imageAlt, publishedAt, modifiedAt, canonLang, sections, faq, images, sources, links, tags, dicts: Map<lang, entry>}
const articleByKey = new Map() // siteHost + '|' + slug -> article

for (const { host } of sites) {
  const { baseArticles, dicts } = siteData.get(host)
  const canonLang = defaultLangForHost(host)
  for (const { obj: a } of baseArticles) {
    const key = host + '|' + a.slug
    if (articleByKey.has(key)) continue
    const rec = {
      slug: a.slug,
      title: a.title ?? null,
      seoTitle: a.seoTitle ?? null,
      seoDescription: a.seoDescription ?? null,
      excerpt: a.excerpt ?? null,
      topicId: topicId(a.topic),
      authorKey: authorKey(a.author),
      type: a.type ?? null,
      category: a.category ?? null,
      categoryLabel: a.categoryLabel ?? null,
      topicLabel: a.topicLabel ?? null,
      grp: a.group ?? null,
      hidden: a.hidden === true,
      imageUrl: a.image ?? null,
      imageAlt: a.imageAlt ?? null,
      publishedAt: a.datePublished || null,
      modifiedAt: a.dateModified || null,
      canonLang: a.lang || canonLang,
      sections: normalizeSections(a.sections),
      faq: normalizeFaq(a.faq),
      images: Array.isArray(a.images) ? a.images : [],
      sources: normalizeSources(a.sources),
      links: normalizeLinks(a.internalLinks),
      tags: Array.isArray(a.tags) ? a.tags : [],
      dicts: new Map(),
    }
    // Переводы из словаря этого же сайта
    for (const [lang, dict] of dicts) {
      const entry = dict?.articles?.[a.slug]
      if (entry) rec.dicts.set(lang, entry)
    }
    articles.push(rec)
    articleByKey.set(key, rec)
  }
}

// Review-статья: базы нет, каноническая запись — ru-запись словаря
const REVIEW_SLUG = 'review-bio-cell-replacement'
let reviewRec = null
for (const { host } of sites) {
  const { dicts } = siteData.get(host)
  for (const [lang, dict] of dicts) {
    const entry = dict?.articles?.[REVIEW_SLUG]
    if (!entry) continue
    if (!reviewRec) {
      reviewRec = {
        slug: REVIEW_SLUG, topicId: null, authorKey: null, type: 'review',
        category: null, categoryLabel: entry.categoryLabel ?? null, topicLabel: entry.topicLabel ?? null,
        grp: null, hidden: false, imageUrl: entry.image ?? null, imageAlt: entry.imageAlt ?? null,
        publishedAt: null, modifiedAt: null, canonLang: 'ru',
        sections: normalizeSections(entry.sections), faq: normalizeFaq(entry.faq),
        images: [], sources: [], links: [], tags: [], dicts: new Map(),
      }
      articles.push(reviewRec)
    }
    reviewRec.dicts.set(lang, entry)
  }
}

// --- Вставка ----------------------------------------------------------------
const client = new pg.Client({ connectionString: DATABASE_URL })
await client.connect()
const q = (text, params) => client.query(text, params)

try {
  await q('BEGIN')
  // Полная перемиграция: очищаем все таблицы перед вставкой
  await q('TRUNCATE article_publications, article_tags, article_links, article_sources, article_images, article_faqs, article_section_items, article_paragraphs, article_sections, article_translations, articles, authors, site_topics, topics, sites RESTART IDENTITY CASCADE')

  const siteIds = new Map()
  for (const s of sites) {
    const r = await q('INSERT INTO sites (host, default_lang) VALUES ($1, $2) RETURNING id', [s.host, s.defaultLang])
    siteIds.set(s.host, r.rows[0].id)
  }

  const topicIdMap = new Map()
  for (const [slug, seq] of topicIds) {
    const r = await q('INSERT INTO topics (slug) VALUES ($1) RETURNING id', [slug])
    topicIdMap.set(seq, r.rows[0].id)
  }

  const authorIdMap = new Map()
  for (const rec of articles) {
    if (!rec.authorKey || authorIdMap.has(rec.authorKey)) continue
    const [name, role, bio] = JSON.parse(rec.authorKey)
    const r = await q('INSERT INTO authors (name, role, bio) VALUES ($1, $2, $3) RETURNING id', [name, role, bio])
    authorIdMap.set(rec.authorKey, r.rows[0].id)
  }

  const articleIds = new Map()
  for (const rec of articles) {
    const r = await q(
      `INSERT INTO articles (topic_id, author_id, type, category, category_label, topic_label, grp, hidden, image_url, image_alt, published_at, modified_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING id`,
      [rec.topicId ? topicIdMap.get(rec.topicId) : null, authorIdMap.get(rec.authorKey) ?? null,
       rec.type, rec.category, rec.categoryLabel, rec.topicLabel, rec.grp, rec.hidden,
       rec.imageUrl, rec.imageAlt, rec.publishedAt, rec.modifiedAt]
    )
    articleIds.set(rec, r.rows[0].id)
  }

  // Переводы + разделы + FAQ
  const pick = (rec, e) => ({
    title: e?.title ?? rec.title,
    seoTitle: e?.seoTitle ?? rec.seoTitle,
    seoDescription: e?.seoDescription ?? rec.seoDescription,
    excerpt: e?.excerpt ?? rec.excerpt,
    imageUrl: e?.image ?? rec.imageUrl,
    imageAlt: e?.imageAlt ?? rec.imageAlt,
    category: e?.category ?? rec.category,
    categoryLabel: e?.categoryLabel ?? rec.categoryLabel,
    topicLabel: e?.topicLabel ?? rec.topicLabel,
  })

  for (const rec of articles) {
    const aid = articleIds.get(rec)
    // Канонический язык: base + canonical-dict (legacy mergeLocalizedSite {...base,...dict})
    const canonDict = rec.dicts.get(rec.canonLang) || null
    const langs = [{ lang: rec.canonLang, entry: canonDict, canonical: true }]
    for (const [lang, entry] of rec.dicts) {
      if (lang !== rec.canonLang) langs.push({ lang, entry, canonical: false })
    }

    for (const { lang, entry, canonical } of langs) {
      const m = pick(rec, entry)
      await q(
        `INSERT INTO article_translations (article_id, lang, title, seo_title, seo_description, excerpt, image_url, image_alt, category, category_label, topic_label)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [aid, lang, m.title ?? rec.slug, m.seoTitle, m.seoDescription, m.excerpt,
         m.imageUrl, m.imageAlt, m.category, m.categoryLabel, m.topicLabel]
      )

      // Разделы: из записи словаря, иначе канонические
      const sections = entry?.sections?.length ? normalizeSections(entry.sections) : (canonical ? rec.sections : [])
      for (let i = 0; i < sections.length; i++) {
        const s = sections[i]
        const sr = await q(
          'INSERT INTO article_sections (article_id, lang, position, heading, note) VALUES ($1, $2, $3, $4, $5) RETURNING id',
          [aid, lang, i + 1, s.heading, s.note]
        )
        const sid = sr.rows[0].id
        for (let j = 0; j < s.paragraphs.length; j++) {
          await q('INSERT INTO article_paragraphs (section_id, position, text) VALUES ($1, $2, $3)', [sid, j + 1, String(s.paragraphs[j])])
        }
        for (let j = 0; j < s.list.length; j++) {
          await q('INSERT INTO article_section_items (section_id, position, text) VALUES ($1, $2, $3)', [sid, j + 1, String(s.list[j])])
        }
      }

      // FAQ: normalized из записи, иначе канонический (для canonical-языка)
      const faq = normalizeFaq(entry?.faq)
      const faqRows = faq.length ? faq : (canonical ? rec.faq : [])
      for (let i = 0; i < faqRows.length; i++) {
        await q('INSERT INTO article_faqs (article_id, lang, position, question, answer) VALUES ($1, $2, $3, $4, $5)',
          [aid, lang, i + 1, faqRows[i].question, faqRows[i].answer])
      }
    }

    // Изображения тела, источники, ссылки, теги — article-level
    for (let i = 0; i < rec.images.length; i++) {
      await q('INSERT INTO article_images (article_id, position, url, alt) VALUES ($1, $2, $3, $4)', [aid, i + 1, rec.images[i].url, rec.images[i].alt ?? null])
    }
    for (let i = 0; i < rec.sources.length; i++) {
      await q('INSERT INTO article_sources (article_id, position, url, title) VALUES ($1, $2, $3, $4)', [aid, i + 1, rec.sources[i].url, rec.sources[i].title])
    }
    for (let i = 0; i < rec.links.length; i++) {
      await q('INSERT INTO article_links (article_id, position, href, anchor, title) VALUES ($1, $2, $3, $4, $5)', [aid, i + 1, rec.links[i].href, rec.links[i].anchor, rec.links[i].title])
    }
    for (let i = 0; i < rec.tags.length; i++) {
      await q('INSERT INTO article_tags (article_id, position, tag) VALUES ($1, $2, $3)', [aid, i + 1, String(rec.tags[i])])
    }
  }

  // Публикации
  for (const { host } of sites) {
    const { baseArticles } = siteData.get(host)
    const sid = siteIds.get(host)
    for (const { obj: a } of baseArticles) {
      const rec = articleByKey.get(host + '|' + a.slug)
      await q('INSERT INTO article_publications (site_id, article_id, slug) VALUES ($1, $2, $3)', [sid, articleIds.get(rec), a.slug])
    }
    if (reviewRec && reviewRec.dicts.size) {
      // review публикуется на всех сайтах, где есть его словарные записи
      const { dicts } = siteData.get(host)
      let hosted = false
      for (const dict of dicts.values()) if (dict?.articles?.[REVIEW_SLUG]) hosted = true
      if (hosted) await q('INSERT INTO article_publications (site_id, article_id, slug) VALUES ($1, $2, $3)', [sid, articleIds.get(reviewRec), REVIEW_SLUG])
    }
  }

  // site_topics: объединение тем опубликованных статей
  await q(
    `INSERT INTO site_topics (site_id, topic_id)
     SELECT DISTINCT p.site_id, a.topic_id
     FROM article_publications p
     JOIN articles a ON a.id = p.article_id
     WHERE a.topic_id IS NOT NULL`
  )

  await q('COMMIT')

  const counts = {}
  for (const t of ['sites', 'topics', 'site_topics', 'authors', 'articles', 'article_translations', 'article_sections', 'article_paragraphs', 'article_section_items', 'article_faqs', 'article_images', 'article_sources', 'article_links', 'article_tags', 'article_publications']) {
    counts[t] = (await q(`SELECT count(*)::int AS c FROM ${t}`)).rows[0].c
  }
  console.log('Миграция завершена. Количество строк:')
  console.log(counts)
} catch (e) {
  await q('ROLLBACK')
  console.error('Ошибка миграции:', e.message)
  process.exitCode = 1
} finally {
  await client.end()
}
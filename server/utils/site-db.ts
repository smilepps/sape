/**
 * Серверный слой данных поверх PostgreSQL (вариант Б).
 *
 * Всё из БД: хрома сайта (site_chrome, site_i18n; categories/groups/navSections
 * по индексу), статьи и переводы -> legacy articleTranslations / mergeArticle.
 */
import { dbQuery, dbQueryOne } from './db'
import {
  SUPPORTED_LANGS, normalizeHost, normalizeLang, defaultLangForHost,
  mergeLocalizedSite,
} from './site-loader'

interface SiteRow { id: number; host: string; default_lang: string }
interface TranslationRow {
  article_id: number; lang: string; title: string; seo_title: string | null
  seo_description: string | null; excerpt: string | null
  image_url: string | null; image_alt: string | null
  category: string | null; category_label: string | null; topic_label: string | null
}
interface PublicationRow {
  id: number; slug: string; topic_slug: string | null
  type: string | null; category: string | null; category_label: string | null
  topic_label: string | null; grp: string | null; hidden: boolean
  image_url: string | null; image_alt: string | null
  published_at: string | null; modified_at: string | null
}

function isoDate(d: string | Date | null) {
  if (!d) return ''
  if (d instanceof Date) return d.toISOString().slice(0, 10)
  return String(d).slice(0, 10)
}

/** Сводка статьи для списков (legacy ARTICLE_SUMMARY_FIELDS): база = канонический перевод, оверлей = выбранный словарь. */
function summarize(pub: PublicationRow, canon: TranslationRow | null, tr: TranslationRow | null, tags: string[], faq: any[]) {
  const pick = <K extends keyof TranslationRow>(k: K, pubFallback: any = '') =>
    (tr?.[k] ?? canon?.[k] ?? pubFallback) as any
  return {
    slug: pub.slug,
    title: pick('title', pub.slug),
    seoTitle: pick('seo_title'),
    seoDescription: pick('seo_description'),
    excerpt: pick('excerpt'),
    category: tr?.category ?? canon?.category ?? pub.category ?? '',
    categoryLabel: pick('category_label', pub.category_label ?? ''),
    topic: pub.topic_slug || '',
    topicLabel: pick('topic_label', pub.topic_label ?? ''),
    group: pub.grp || '',
    hidden: pub.hidden === true,
    image: tr?.image_url ?? canon?.image_url ?? pub.image_url ?? '',
    imageAlt: tr?.image_alt ?? canon?.image_alt ?? pub.image_alt ?? '',
    tags,
    datePublished: isoDate(pub.published_at),
    dateModified: isoDate(pub.modified_at),
    faq,
  }
}

/** Загрузка сайта для хоста: articleTranslations + хрома из БД. */
export async function loadSiteForHostDb(host: string, lang?: string) {
  const hostname = normalizeHost(host)
  const language = normalizeLang(lang || defaultLangForHost(hostname), hostname)
  const candidates = [hostname]
  if (hostname === 'localhost' || hostname === 'bio.localhost' || hostname === '127.0.0.1') {
    candidates.push('bio.com')
  }
  const fallbackLang = defaultLangForHost(hostname)

  for (const candidate of candidates) {
    const siteRow = await dbQueryOne<SiteRow>('SELECT id, host, default_lang FROM sites WHERE host = $1', [candidate])
    if (!siteRow) continue

    // Хрома сайта из БД (site_chrome); нет хромы — пропускаем
    const chrome = await dbQueryOne<{ data: any }>('SELECT data FROM site_chrome WHERE site_id = $1', [siteRow.id])
    const base: any = chrome?.data || null
    if (!base) continue

    let dict: any = await dbQueryOne<{ data: any }>(
      'SELECT data FROM site_i18n WHERE site_id = $1 AND lang = $2', [siteRow.id, language]
    ).then((r) => r?.data ?? null)
    let effectiveDictLang = language
    if (!dict && language !== fallbackLang) {
      dict = await dbQueryOne<{ data: any }>(
        'SELECT data FROM site_i18n WHERE site_id = $1 AND lang = $2', [siteRow.id, fallbackLang]
      ).then((r) => r?.data ?? null)
      effectiveDictLang = fallbackLang
    }

    // Публикации сайта в порядке slug (legacy readdir — алфавитный)
    const pubs = await dbQuery<PublicationRow[]>(
      `SELECT a.id, p.slug, t.slug AS topic_slug, a.type, a.category, a.category_label,
              a.topic_label, a.grp, a.hidden, a.image_url, a.image_alt, a.published_at, a.modified_at
       FROM article_publications p
       JOIN articles a ON a.id = p.article_id
       LEFT JOIN topics t ON t.id = a.topic_id
       WHERE p.site_id = $1
       ORDER BY p.slug`,
      [siteRow.id]
    )
    const ids = pubs.map((p) => p.id)
    const articleTranslations: Record<string, any> = {}

    if (ids.length) {
      const trs = await dbQuery<TranslationRow[]>(
        `SELECT article_id, lang, title, seo_title, seo_description, excerpt,
                image_url, image_alt, category, category_label, topic_label
         FROM article_translations
         WHERE article_id = ANY($1) AND lang = ANY($2)`,
        [ids, [effectiveDictLang, fallbackLang]]
      )
      const byKey = new Map(trs.map((t) => [`${t.article_id}|${t.lang}`, t]))
      const canonical = new Map(
        trs.filter((t) => t.lang === fallbackLang).map((t) => [t.article_id, t])
      )
      const tags = await dbQuery<{ article_id: number; tag: string }[]>(
        'SELECT article_id, tag FROM article_tags WHERE article_id = ANY($1) ORDER BY article_id, position',
        [ids]
      )
      const tagsBy = new Map<number, string[]>()
      for (const t of tags) {
        if (!tagsBy.has(t.article_id)) tagsBy.set(t.article_id, [])
        tagsBy.get(t.article_id)!.push(t.tag)
      }
      const faqs = await dbQuery<{ article_id: number; lang: string; question: string; answer: string }[]>(
        `SELECT article_id, lang, question, answer FROM article_faqs
         WHERE article_id = ANY($1) AND lang = ANY($2) ORDER BY article_id, lang, position`,
        [ids, [effectiveDictLang, fallbackLang]]
      )
      const faqBy = new Map<string, any[]>()
      for (const f of faqs) {
        const k = `${f.article_id}|${f.lang}`
        if (!faqBy.has(k)) faqBy.set(k, [])
        faqBy.get(k)!.push({ question: f.question, answer: f.answer })
      }

      for (const pub of pubs) {
        // Оверлей строго из выбранного словаря (legacy mergeLocalizedSite: один dict)
        const tr = byKey.get(`${pub.id}|${effectiveDictLang}`) || null
        const pubFaq = faqBy.get(`${pub.id}|${effectiveDictLang}`)
          || faqBy.get(`${pub.id}|${fallbackLang}`)
          || []
        articleTranslations[pub.slug] = summarize(pub, canonical.get(pub.id) || null, tr, tagsBy.get(pub.id) || [], pubFaq)
      }
    }

    const merged: any = mergeLocalizedSite(base, dict, language)
    merged.articleTranslations = articleTranslations
    merged.lang = (dict && dict.lang) || language
    return { site: merged, host: candidate, lang: language }
  }

  return { site: null, host: hostname, lang: language }
}

/** Полная статья для страницы /article/[slug]: base + translation (legacy mergeArticle). */
export async function loadArticleForHost(host: string, slug: string, lang?: string) {
  const hostname = normalizeHost(host)
  const language = normalizeLang(lang || defaultLangForHost(hostname), hostname)
  const candidates = [hostname]
  if (hostname === 'localhost' || hostname === 'bio.localhost' || hostname === '127.0.0.1') {
    candidates.push('bio.com')
  }
  const fallbackLang = defaultLangForHost(hostname)

  for (const candidate of candidates) {
    const siteRow = await dbQueryOne<SiteRow>('SELECT id, host, default_lang FROM sites WHERE host = $1', [candidate])
    if (!siteRow) continue
    const pub = await dbQueryOne<{ article_id: number }>(
      'SELECT article_id FROM article_publications WHERE site_id = $1 AND slug = $2',
      [siteRow.id, slug]
    )
    if (!pub) continue
    const aid = pub.article_id

    const art = await dbQueryOne<any>(
      `SELECT a.id, t.slug AS topic_slug, a.type, a.category, a.category_label, a.topic_label,
              a.grp, a.hidden, a.image_url, a.image_alt, a.published_at, a.modified_at
       FROM articles a LEFT JOIN topics t ON t.id = a.topic_id WHERE a.id = $1`,
      [aid]
    )
    if (!art) continue
    const canonLang = siteRow.default_lang

    const build = async (language_: string) => {
      const tr = await dbQueryOne<TranslationRow>(
        `SELECT article_id, lang, title, seo_title, seo_description, excerpt,
                image_url, image_alt, category, category_label, topic_label
         FROM article_translations WHERE article_id = $1 AND lang = $2`,
        [aid, language_]
      )
      if (!tr) return null
      const sections = await dbQuery<any[]>(
        'SELECT id, heading, note FROM article_sections WHERE article_id = $1 AND lang = $2 ORDER BY position',
        [aid, language_]
      )
      const sectionIds = sections.map((s) => s.id)
      let paragraphs: any[] = []
      let items: any[] = []
      if (sectionIds.length) {
        paragraphs = await dbQuery<any[]>(
          'SELECT section_id, text FROM article_paragraphs WHERE section_id = ANY($1) ORDER BY section_id, position',
          [sectionIds]
        )
        items = await dbQuery<any[]>(
          'SELECT section_id, text FROM article_section_items WHERE section_id = ANY($1) ORDER BY section_id, position',
          [sectionIds]
        )
      }
      const faq = await dbQuery<any[]>(
        'SELECT question, answer FROM article_faqs WHERE article_id = $1 AND lang = $2 ORDER BY position',
        [aid, language_]
      )
      return {
        title: tr.title,
        seoTitle: tr.seo_title || '',
        seoDescription: tr.seo_description || '',
        excerpt: tr.excerpt || '',
        image: tr.image_url || art.image_url || '',
        imageAlt: tr.image_alt || art.image_alt || '',
        category: tr.category ?? art.category ?? '',
        categoryLabel: tr.category_label ?? art.category_label ?? '',
        topicLabel: tr.topic_label ?? art.topic_label ?? '',
        sections: sections.map((s) => ({
          heading: s.heading || '',
          paragraphs: paragraphs.filter((p) => p.section_id === s.id).map((p) => p.text),
          list: items.filter((i) => i.section_id === s.id).map((i) => i.text),
          ...(s.note ? { note: s.note } : {}),
        })),
        faq,
      }
    }

    const base = await build(canonLang)
    if (!base) continue
    // Канонический base: поля уровня статьи + канонические перевод/разделы
    const baseFull = {
      ...base,
      slug,
      type: art.type || '',
      category: art.category || '',
      topic: art.topic_slug || '',
      group: art.grp || '',
      hidden: art.hidden === true,
      datePublished: isoDate(art.published_at),
      dateModified: isoDate(art.modified_at),
    }
    const translation = language === canonLang ? null : await build(language)
    return { base: baseFull, translation, host: candidate, lang: language }
  }

  return { base: null, translation: null, host: hostname, lang: language }
}
/**
 * Серверный слой данных поверх PostgreSQL.
 *
 * Только русский язык: понятие зон и языков удалено. Контент сайта целиком
 * собирается одним-двумя запросами через LEFT JOIN, результат кэшируется
 * на 60 секунд (таблицы малы и меняются редко).
 */
import { dbQuery, dbQueryOne } from './db'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadSiteRegistry, normalizeSiteDomain, type SiteRegistryEntry } from './site-registry'

const TOPIC_DIR = process.env.TOPIC_DIR || join(process.cwd(), 'components', 'topic')

export function normalizeHost(host = '') {
  return String(host).split(':')[0].trim().toLowerCase()
}

function readPerTopicSite(topic = ''): any | null {
  if (!/^[a-z0-9._-]+$/i.test(topic)) return null
  const file = join(TOPIC_DIR, topic, 'site.json')
  try { return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null } catch { return null }
}

/** Кандидаты для локальной тематики: `<topic>.localhost` -> `<topic>`. */
function topicCandidates(hostname: string): string[] {
  const out = [hostname]
  if (hostname.endsWith('.localhost')) out.push(hostname.slice(0, -'.localhost'.length))
  return [...new Set(out)]
}

function registryKey(value = '') {
  const normalized = normalizeSiteDomain(value)
  return normalized || String(value || '').trim().toLowerCase()
}

async function readRegistry(): Promise<SiteRegistryEntry[]> {
  try { return await loadSiteRegistry() } catch { return [] }
}

function registryMatchForHost(hostname: string, registry: SiteRegistryEntry[]): SiteRegistryEntry | null {
  const normalized = normalizeHost(hostname)
  const candidates = topicCandidates(normalized)
  const key = registryKey(normalized)

  // Сначала точное совпадение домена/хоста — иначе `bio.localhost`
  // ошибочно матчится на `bio.com` по topic-кандидату `bio`.
  const exact = registry.find((entry) => {
    const domain = registryKey(entry.domain)
    const host = registryKey(entry.host)
    return (domain && domain === key) || (host && host === key)
  }) || null
  if (exact) return exact

  const match = registry.find((entry) => candidates.includes(entry.topic)) || null
  if (match) return match

  if (normalized === 'localhost' || normalized === '127.0.0.1') {
    return registry.find((entry) => entry.localhost) || null
  }
  return null
}

function registryTopicForHost(hostname: string, registry: SiteRegistryEntry[]): string {
  return registryMatchForHost(hostname, registry)?.topic || ''
}

/**
 * Хост -> список значений `sites.host`, которые могут ему соответствовать.
 * Сюда же добавляются домен и хост найденной записи реестра, чтобы
 * `<topic>.localhost` попадал на строку сайта с контентом из БД.
 */
function candidatesForHost(hostname: string, registry: SiteRegistryEntry[]): string[] {
  const normalized = normalizeHost(hostname)
  const out = topicCandidates(normalized)
  const key = registryKey(normalized)

  for (const entry of registry) {
    const domain = registryKey(entry.domain)
    const host = registryKey(entry.host)
    if ((domain && domain === key) || (host && host === key) || out.includes(entry.topic)) {
      out.push(entry.topic, entry.domain, entry.host)
    }
  }

  if (normalized === 'localhost' || normalized === '127.0.0.1') {
    const localOnly = registry.find((entry) => entry.localhost)
    if (localOnly) { out.push(localOnly.topic, localOnly.host) }
  }

  return [...new Set(out.filter(Boolean))]
}

function applyLocalIdentity(site: any, hostname: string, topic: string) {
  // Сайт без домена открывается на localhost; канонический адрес — сам локальный host.
  if (hostname.endsWith('.localhost') || hostname === 'localhost' || hostname === '127.0.0.1') {
    site.domain = hostname
    site.canonicalUrl = `http://${hostname}`
    site.host = hostname
    site.topicOnly = true
    site.localhost = true
    site.url = `http://${hostname}`
    if (!site.slug) site.slug = topic
  }
}

function isoDate(value: unknown): string | undefined {
  if (!value) return undefined
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  const match = String(value).match(/^(\d{4}-\d{2}-\d{2})/)
  return match?.[1]
}

/** Кэш готовой карточки сайта на хост: гасим 2-3 DB-запроса на каждый SSR-запрос. */
const SITE_CACHE_TTL_MS = 60_000
const siteCache = new Map<string, { at: number; result: any }>()

interface SiteRow { id: number; host: string; chrome: any; pages: Record<string, any>; siteFaq: any[] }

/** ID сайта по host (с учётом псевдонимов реестра и localhost). */
export async function siteIdForHost(host: string): Promise<number | null> {
  const hostname = normalizeHost(host)
  const registry = await readRegistry()
  const candidates = candidatesForHost(hostname, registry)
  const row = await dbQueryOne<{ id: number }>(
    `SELECT s.id
       FROM sites s
      WHERE s.host = ANY($1::text[])
      ORDER BY array_position($1::text[], s.host)
      LIMIT 1`,
    [candidates],
  )
  return row?.id ?? null
}

export async function loadSiteForHostDb(host: string): Promise<{ site: any; host: string; topic: string }> {
  const hostname = normalizeHost(host)
  const registry = await readRegistry()
  const candidates = candidatesForHost(hostname, registry)
  const topic = registryTopicForHost(hostname, registry)
  // Файловый режим: определить тему по существующему каталогу sites/<topic>, если реестр не знает хост.
  let resolvedTopicSite = topic
  if (!resolvedTopicSite) {
    for (const c of candidates) {
      const dirName = c.replace('.localhost', '')
      if (existsSync(join('/app/sites', dirName, 'articles'))) { resolvedTopicSite = dirName; break }
    }
  }

  const cached = siteCache.get(hostname)
  if (cached && Date.now() - cached.at < SITE_CACHE_TTL_MS) {
    return cached.result
  }

  // Один запрос: сайт + хрома + уникальные страницы + FAQ сайта.
  const rows = await dbQuery<SiteRow[]>(
    `SELECT s.id, s.host,
            c.data AS chrome,
            COALESCE((SELECT json_object_agg(sp.page_key, sp.data)
                        FROM site_pages sp WHERE sp.site_id = s.id), '{}'::json) AS pages,
            COALESCE((SELECT json_agg(json_build_object('question', f.question, 'answer', f.answer)
                                      ORDER BY f.position)
                        FROM site_faq f WHERE f.site_id = s.id), '[]'::json) AS "siteFaq"
       FROM sites s
       LEFT JOIN site_chrome c ON c.site_id = s.id
      WHERE s.host = ANY($1::text[])`,
    [candidates],
  )

  let siteRow: SiteRow | null = null
  for (const candidate of candidates) {
    const key = registryKey(candidate)
    siteRow = rows.find((row) => registryKey(row.host) === key) || null
    if (siteRow) break
  }

  let site: any = null
  let siteHost = hostname

  if (siteRow) {
    const base = siteRow.chrome && typeof siteRow.chrome === 'object'
      ? siteRow.chrome
      : readPerTopicSite(topic)
    if (base) {
      site = { ...base }
      site.siteId = siteRow.id
      site.pages = siteRow.pages && typeof siteRow.pages === 'object' ? siteRow.pages : {}
      site.siteFaq = Array.isArray(siteRow.siteFaq) ? siteRow.siteFaq : []
      siteHost = siteRow.host
    }
  }

  if (!site && resolvedTopicSite) {
    let base = readPerTopicSite(resolvedTopicSite)
    if (!base) {
      const siteJson = join('/app/sites', resolvedTopicSite, 'site.json')
      if (existsSync(siteJson)) {
        try { base = JSON.parse(readFileSync(siteJson, 'utf8')) } catch { base = null }
      }
    }
    if (base) {
      site = { ...base }
      site.pages = {}
      site.siteFaq = []
    }
  }

  if (site) {
    // Статьи: один запрос с LEFT JOIN (перевод, теги, FAQ статьи).
    const articleRows = await dbQuery(
      `SELECT p.slug,
              t.slug AS topic_slug,
              a.type, a.category, a.category_label, a.topic_label, a.grp, a.hidden,
              a.image_url, a.image_alt, a.published_at, a.modified_at,
              tr.title, tr.seo_title, tr.seo_description, tr.excerpt,
              tr.image_url AS tr_image, tr.image_alt AS tr_image_alt,
              tr.category AS tr_category, tr.category_label AS tr_category_label,
              tr.topic_label AS tr_topic_label,
              COALESCE((SELECT json_agg(tg.tag ORDER BY tg.position)
                          FROM article_tags tg WHERE tg.article_id = a.id), '[]'::json) AS tags,
              COALESCE((SELECT json_agg(json_build_object('question', f.question, 'answer', f.answer)
                                        ORDER BY f.position)
                          FROM article_faqs f WHERE f.article_id = a.id), '[]'::json) AS faq
         FROM article_publications p
         JOIN articles a ON a.id = p.article_id
         LEFT JOIN topics t ON t.id = a.topic_id
         LEFT JOIN article_translations tr ON tr.article_id = a.id
        WHERE p.site_id = $1
        ORDER BY p.slug`,
      [siteRow?.id ?? null],
    )

    const articleTranslations: Record<string, any> = {}
    for (const art of articleRows) {
      const slug = String(art.slug || '')
      if (!slug) continue
      articleTranslations[slug] = {
        slug,
        title: art.title || art.slug || slug,
        seoTitle: art.seo_title || undefined,
        seoDescription: art.seo_description || undefined,
        excerpt: art.excerpt || '',
        image: art.tr_image || art.image_url || '',
        imageAlt: art.tr_image_alt || art.image_alt || '',
        category: art.tr_category || art.category || '',
        categoryLabel: art.tr_category_label || art.category_label || '',
        topic: art.topic_slug || '',
        topicLabel: art.tr_topic_label || art.topic_label || '',
        group: art.grp || '',
        hidden: art.hidden === true,
        tags: Array.isArray(art.tags) ? art.tags : [],
        datePublished: isoDate(art.published_at),
        dateModified: isoDate(art.modified_at),
        faq: Array.isArray(art.faq) ? art.faq : [],
      }
    }
    site.articleTranslations = articleTranslations
  }

  // Topic всегда из реестра: без него клиент (app.vue) не найдёт Layout топика.
  if (site && !site.topic && topic) site.topic = topic

  if (site) applyLocalIdentity(site, hostname, resolvedTopicSite || topic)

  const result = { site, host: siteHost, topic }
  siteCache.set(hostname, { at: Date.now(), result })
  return result
}

export async function loadArticleForHost(
  host: string,
  slug: string,
): Promise<{ base: any; translation: null; host: string; topic: string }> {
  const hostname = normalizeHost(host)
  const registry = await readRegistry()
  const topic = registryTopicForHost(hostname, registry)
  const candidates = candidatesForHost(hostname, registry)
  // Файловый режим: определить тему по существующему каталогу sites/<topic>, если реестр не знает хост.
  let resolvedTopic = topic
  if (!resolvedTopic) {
    for (const c of candidates) {
      const dirName = c.replace('.localhost', '')
      if (existsSync(join('/app/sites', dirName, 'articles'))) { resolvedTopic = dirName; break }
    }
  }

  if (!slug) return { base: null, translation: null, host: hostname, topic: resolvedTopic }

  // Файловый fallback для локальных тем без записи в БД (sites/<topic>/articles/<slug>.json).
  const diskArticle = readArticleFromDisk(resolvedTopic, slug)
  if (diskArticle) return diskArticle

  // Один запрос: статья + перевод + разделы с абзацами/элементами + FAQ.
  const row = await dbQueryOne(
    `SELECT a.id,
            t.slug AS topic_slug,
            a.type, a.category, a.category_label, a.topic_label, a.grp, a.hidden,
            a.image_url, a.image_alt, a.published_at, a.modified_at,
            tr.title, tr.seo_title, tr.seo_description, tr.excerpt,
            tr.image_url AS tr_image, tr.image_alt AS tr_image_alt,
            tr.category AS tr_category, tr.category_label AS tr_category_label,
            tr.topic_label AS tr_topic_label,
            COALESCE((SELECT json_agg(x ORDER BY x.position) FROM (
                        SELECT s.id, s.heading, s.note, s.position,
                               COALESCE((SELECT json_agg(pp.text ORDER BY pp.position)
                                           FROM article_paragraphs pp WHERE pp.section_id = s.id), '[]'::json) AS paragraphs,
                               COALESCE((SELECT json_agg(si.text ORDER BY si.position)
                                           FROM article_section_items si WHERE si.section_id = s.id), '[]'::json) AS list
                          FROM article_sections s
                         WHERE s.article_id = a.id
                      ) x), '[]'::json) AS sections,
            COALESCE((SELECT json_agg(json_build_object('question', f.question, 'answer', f.answer)
                                      ORDER BY f.position)
                        FROM article_faqs f WHERE f.article_id = a.id), '[]'::json) AS faq
       FROM article_publications p
       JOIN articles a ON a.id = p.article_id
       LEFT JOIN topics t ON t.id = a.topic_id
       LEFT JOIN article_translations tr ON tr.article_id = a.id
      WHERE p.slug = $1
        AND p.site_id = (SELECT s2.id FROM sites s2 WHERE s2.host = ANY($2::text[]) LIMIT 1)`,
    [slug, candidates],
  )

  if (!row) return { base: null, translation: null, host: hostname, topic: resolvedTopic }

  const base = {
    slug,
    type: row.type || '',
    category: row.tr_category || row.category || '',
    categoryLabel: row.tr_category_label || row.category_label || '',
    topic: row.topic_slug || '',
    topicLabel: row.tr_topic_label || row.topic_label || '',
    group: row.grp || '',
    hidden: row.hidden === true,
    title: row.title || slug,
    seoTitle: row.seo_title || undefined,
    seoDescription: row.seo_description || undefined,
    excerpt: row.excerpt || '',
    image: row.tr_image || row.image_url || '',
    imageAlt: row.tr_image_alt || row.image_alt || '',
    datePublished: isoDate(row.published_at),
    dateModified: isoDate(row.modified_at),
    sections: Array.isArray(row.sections) ? row.sections.map((s: any) => ({
      heading: s.heading || '',
      paragraphs: Array.isArray(s.paragraphs) ? s.paragraphs : [],
      ...(s.note ? { note: s.note } : {}),
      list: Array.isArray(s.list) ? s.list : [],
    })) : [],
    faq: Array.isArray(row.faq) ? row.faq : [],
  }

  return { base, translation: null, host: hostname, topic: resolvedTopic }
}

/** Читает статью с диска (файловый режим тем без БД): sites/<topic>/articles/<slug>.json. */
function readArticleFromDisk(topic: string | null, slug: string): { base: any; translation: null; host: string; topic: string } | null {
  if (!topic) return null
  const filePath = join('/app/sites', topic, 'articles', slug + '.json')
  try {
    if (!existsSync(filePath)) return null
    const a = JSON.parse(readFileSync(filePath, 'utf8'))
    const base = {
      slug,
      type: a.type || '',
      category: a.category || '',
      categoryLabel: a.categoryLabel || '',
      topic: a.topic || '',
      topicLabel: a.topicLabel || '',
      group: a.group || '',
      hidden: a.hidden === true,
      title: a.title || slug,
      seoTitle: a.seoTitle || undefined,
      seoDescription: a.seoDescription || undefined,
      excerpt: a.excerpt || '',
      image: a.image || '',
      imageAlt: a.imageAlt || '',
      images: Array.isArray(a.images) ? a.images : [],
      sources: Array.isArray(a.sources) ? a.sources : [],
      tags: Array.isArray(a.tags) ? a.tags : [],
      datePublished: a.datePublished || '',
      dateModified: a.dateModified || '',
      sections: Array.isArray(a.sections) ? a.sections : [],
      faq: Array.isArray(a.faq) ? a.faq : [],
    }
    return { base, translation: null, host: topic, topic }
  }
  catch {
    return null
  }
}
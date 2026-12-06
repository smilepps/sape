import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

export const SUPPORTED_LANGS = [
  'en', 'ru', 'es', 'de', 'fr', 'zh', 'ja',
  'uk', 'ko', 'pt', 'bn', 'it', 'fa', 'cs', 'zh-hk', 'pl',
]
export const DEFAULT_LANG = 'en'

const DEFAULT_SITES_DIR = process.env.SITES_DIR || '/app/content/sites'

export function normalizeHost(host = '') {
  return String(host).split(':')[0].trim().toLowerCase()
}

export function isRussianOnlyHost(host = '') {
  const hostname = normalizeHost(host)
  return hostname.endsWith('.ru') || hostname.endsWith('.xn--p1ai')
}

export function isRussianDefaultHost(host = '') {
  const hostname = normalizeHost(host)
  return isRussianOnlyHost(hostname)
    || hostname === 'bio.localhost'
    || hostname === 'dwsads.localhost'
}

export function defaultLangForHost(host = '') {
  return isRussianDefaultHost(host) ? 'ru' : DEFAULT_LANG
}

export function normalizeLang(lang = '', host = '') {
  if (isRussianOnlyHost(host)) return 'ru'
  const fallback = defaultLangForHost(host)
  return SUPPORTED_LANGS.includes(lang) ? lang : fallback
}

export function langFromCookie(cookie = '', host = '') {
  if (isRussianOnlyHost(host)) return 'ru'
  const fallback = defaultLangForHost(host)
  const match = String(cookie).match(/(?:^|; )lang=([^;]+)/)
  if (!match) return fallback
  try {
    return normalizeLang(decodeURIComponent(match[1]), host)
  } catch {
    return fallback
  }
}

function readJson(filePath: string) {
  try {
    return JSON.parse(readFileSync(filePath, 'utf8'))
  } catch {
    return null
  }
}

// Site configs are read on every SSR request. A short TTL cache keeps edits
// visible after a page refresh while avoiding re-reading every article file
// (hundreds of KB) on each request.
const SITE_CACHE_TTL_MS = Number(process.env.SITE_CACHE_TTL_MS || 1500)
const siteCache = new Map<string, { at: number; signature: string; result: any }>()

// Only metadata used by list pages is kept in the site state. Full article
// bodies (sections/images) are loaded by /article/* on demand, otherwise they
// would be serialized into the HTML payload of every page.
const ARTICLE_SUMMARY_FIELDS = [
  'slug', 'title', 'seoTitle', 'seoDescription', 'excerpt', 'description',
  'category', 'categoryLabel', 'topic', 'topicLabel', 'group', 'hidden',
  'image', 'imageAlt', 'tags', 'datePublished', 'dateModified', 'readingTime',
  'faq',
]

function summarizeArticle(article: any) {
  const summary: Record<string, any> = {}
  if (!article || typeof article !== 'object') return summary
  for (const field of ARTICLE_SUMMARY_FIELDS) {
    if (article[field] !== undefined) summary[field] = article[field]
  }
  return summary
}

function fileMtime(filePath: string) {
  try {
    return statSync(filePath).mtimeMs
  } catch {
    return 0
  }
}

function loadAllArticles(siteDir: string): Record<string, any> {
  const articlesDir = join(siteDir, 'articles')
  const result: Record<string, any> = {}
  if (!existsSync(articlesDir)) return result
  try {
    const files = readdirSync(articlesDir).filter((f) => f.endsWith('.json'))
    for (const file of files) {
      const article = readJson(join(articlesDir, file))
      if (article?.slug) {
        result[article.slug] = article
      }
    }
  } catch {
    // ignore
  }
  return result
}

/**
 * Merges a localized i18n dictionary over the base site.json.
 * Arrays (categories/groups/navSections) are merged by index so that
 * ids/icons from the base config are preserved while labels are localized.
 */
export function mergeLocalizedSite(base: any, dict: any, lang: string, siteDir?: string) {
  const merged: any = { ...base }

  if (dict && dict.site && typeof dict.site === 'object') {
    Object.assign(merged, dict.site)
  }

  for (const key of ['categories', 'groups', 'navSections']) {
    if (Array.isArray(base?.[key]) && Array.isArray(dict?.[key])) {
      merged[key] = base[key].map((item: any, index: number) => ({
        ...item,
        ...(dict[key][index] || {}),
      }))
    }
  }

  // Merge articles: filesystem articles are the source of truth, i18n
  // dictionaries overlay translated metadata. Only lightweight summaries are
  // kept in the site state; full bodies are read by the article page.
  const baseArticles = siteDir ? loadAllArticles(siteDir) : {}
  const i18nArticles = dict && dict.articles && typeof dict.articles === 'object' ? dict.articles : {}
  const articleTranslations: Record<string, any> = {}

  for (const [slug, article] of Object.entries(baseArticles)) {
    articleTranslations[slug] = { ...summarizeArticle(article), slug }
  }
  for (const [slug, article] of Object.entries(i18nArticles)) {
    articleTranslations[slug] = {
      ...(articleTranslations[slug] || {}),
      ...summarizeArticle(article),
      slug,
    }
  }

  merged.articleTranslations = articleTranslations

  merged.lang = (dict && dict.lang) || lang

  return merged
}

export function loadSiteForHost(
  host: string,
  lang: string = defaultLangForHost(host),
  sitesDir: string = DEFAULT_SITES_DIR
) {
  const hostname = normalizeHost(host)
  const language = normalizeLang(lang, hostname)
  const candidates = [hostname]

  // Local aliases used during development.
  if (hostname === 'localhost' || hostname === 'bio.localhost' || hostname === '127.0.0.1') {
    candidates.push('bio.com')
  }

  const fallbackLang = defaultLangForHost(hostname)

  for (const candidate of candidates) {
    const siteDir = join(sitesDir, candidate)
    const basePath = join(siteDir, 'site.json')
    if (!existsSync(basePath)) continue

    const signature = [
      fileMtime(basePath),
      fileMtime(join(siteDir, 'i18n', `${language}.json`)),
      fileMtime(join(siteDir, 'i18n', `${fallbackLang}.json`)),
      fileMtime(join(siteDir, 'articles')),
    ].join('|')
    const cacheKey = `${sitesDir}|${candidate}|${language}`
    const cached = siteCache.get(cacheKey)
    const now = Date.now()
    if (cached && cached.signature === signature && now - cached.at < SITE_CACHE_TTL_MS) {
      return cached.result
    }

    const base = readJson(basePath)
    if (!base) continue

    let dict = readJson(join(siteDir, 'i18n', `${language}.json`))
    if (!dict && language !== fallbackLang) {
      dict = readJson(join(siteDir, 'i18n', `${fallbackLang}.json`))
    }

    const result = {
      site: mergeLocalizedSite(base, dict, language, siteDir),
      host: candidate,
      lang: language,
    }
    siteCache.set(cacheKey, { at: now, signature, result })
    return result
  }

  return { site: null, host: hostname, lang: language }
}

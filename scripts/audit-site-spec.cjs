#!/usr/bin/env node
/**
 * Compliance audit for the canonical Nuxt source tree (SITE_SPEC.md).
 * This checks structure and data, not visual quality of images.
 */
const fs = require('node:fs')
const path = require('node:path')

const root = path.resolve(__dirname, '..')
const sitesRoot = path.join(root, 'content', 'sites')
const publicRoot = path.join(root, 'public')
const requiredLangs = ['en', 'ru', 'es', 'de', 'fr', 'zh', 'ja', 'uk', 'ko', 'pt', 'bn', 'it', 'fa', 'cs', 'zh-hk', 'pl']
const russianOnlyHosts = new Set(['bio.localhost', 'dwsads.localhost'])
const issues = []
let articleCount = 0

function isRussianOnly(site, host) {
  return russianOnlyHosts.has(host) || site.zone === 'ru' || host.endsWith('.ru') || host.endsWith('.xn--p1ai')
}

function isDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))
}

function add(site, article, message) {
  issues.push(`${site}${article ? '/' + article : ''}: ${message}`)
}

function readJson(file, site, article, label) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    add(site, article, `${label || 'JSON'} invalid: ${error.message}`)
    return null
  }
}

function textOf(article) {
  return (article.sections || [])
    .flatMap((section) => [section.heading, ...(section.paragraphs || []), ...(section.list || []), section.note])
    .filter(Boolean)
    .join(' ')
}

function words(value) {
  return String(value || '').split(/\s+/).filter(Boolean).length
}

function imagePath(src) {
  if (!src || /^https?:\/\//.test(src)) return null
  return path.join(publicRoot, src.replace(/^\//, ''))
}

function checkImage(site, article, src, alt, label) {
  if (!src) return add(site, article, `${label} missing`)
  const disk = imagePath(src)
  if (disk && !fs.existsSync(disk)) add(site, article, `${label} file missing: ${src}`)
  if (!String(alt || '').trim()) add(site, article, `${label} alt missing`)
}

function validFaq(item) {
  const question = item?.question ?? item?.q
  const answer = item?.answer ?? item?.a
  return String(question || '').trim() && String(answer || '').trim()
}

if (!fs.existsSync(sitesRoot)) {
  console.error('content/sites not found')
  process.exit(1)
}

const siteDirs = fs.readdirSync(sitesRoot).filter((name) => fs.existsSync(path.join(sitesRoot, name, 'site.json')))
for (const host of siteDirs) {
  const siteDir = path.join(sitesRoot, host)
  const site = readJson(path.join(siteDir, 'site.json'), host, '', 'site.json') || {}
  if (!site.domain || site.domain !== host) add(host, '', `site.domain mismatch: ${site.domain || '(missing)'}`)
  if (!site.brand && !site.name) add(host, '', 'brand/name missing')
  if (!site.designTokens || typeof site.designTokens !== 'object') add(host, '', 'designTokens missing')
  if (!Array.isArray(site.homeBlocks) || site.homeBlocks.length < 4) add(host, '', 'homeBlocks must contain at least 4 blocks')

  const i18nDir = path.join(siteDir, 'i18n')
  const langs = fs.existsSync(i18nDir) ? fs.readdirSync(i18nDir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : []
  if (!langs.length) add(host, '', 'i18n/*.json missing')

  const russianOnly = host === 'bio.localhost' || host === 'dwsads.localhost' || site.zone === 'ru' || host.endsWith('.ru') || host.endsWith('.xn--p1ai')
  if (isRussianOnly(site, host) && host !== 'bio.localhost' && host !== 'dwsads.localhost') {
    if (langs.length !== 1 || langs[0] !== 'ru') add(host, '', `Russian-only site must have only i18n/ru.json; found ${langs.join(',')}`)
  }
  if (host === 'bio.localhost' || host === 'dwsads.localhost') {
    for (const lang of requiredLangs) if (!langs.includes(lang)) add(host, '', `16-language site missing i18n/${lang}.json`)
    if (langs.length !== 16) add(host, '', `16-language site has ${langs.length} i18n files`)
  }

  const articlesDir = path.join(siteDir, 'articles')
  const articleFiles = fs.existsSync(articlesDir) ? fs.readdirSync(articlesDir).filter((f) => f.endsWith('.json')) : []
  if (!articleFiles.length) add(host, '', 'no articles')
  for (const file of articleFiles) {
    articleCount++
    const article = readJson(path.join(articlesDir, file), host, file, 'article') || {}
    const slug = article.slug || file.replace(/\.json$/, '')
    for (const field of ['title', 'excerpt', 'slug', 'author', 'seoTitle', 'seoDescription', 'image', 'imageAlt', 'category', 'categoryLabel', 'topic', 'topicLabel']) {
      if (!String(article[field] || '').trim()) add(host, slug, `${field} missing`)
    }
    if (!isDate(article.datePublished)) add(host, slug, 'datePublished missing/invalid YYYY-MM-DD')
    if (!isDate(article.dateModified)) add(host, slug, 'dateModified missing/invalid YYYY-MM-DD')
    if (!Array.isArray(article.tags) || article.tags.filter(Boolean).length < 2) add(host, slug, 'tags must contain at least 2 tags')
    if (!Array.isArray(article.sources) || !article.sources.length) add(host, slug, 'sources missing/empty')
    if (!Array.isArray(article.sections) || article.sections.length < 5) add(host, slug, 'at least 5 sections required')
    if (words(textOf(article)) < 550) add(host, slug, `word count < 550 (${words(textOf(article))})`)
    if (!Array.isArray(article.faq) || article.faq.length < 2) add(host, slug, 'FAQ must contain at least 2 items')
    else if (article.faq.some((item) => !validFaq(item))) add(host, slug, 'FAQ contains empty question/answer')
    if (!Array.isArray(article.images) || article.images.length < 1 || article.images.length > 3) add(host, slug, 'images must contain 1-3 inner images')
    checkImage(host, slug, article.image, article.imageAlt, 'cover image')
    for (const [index, image] of (article.images || []).entries()) checkImage(host, slug, image.url, image.alt, `images[${index}]`)
    if (!/<a\s+[^>]*href=["']\/(?:article\/|category\/)/i.test(textOf(article))) add(host, slug, 'no internal article/category link detected')
  }
}

console.log(JSON.stringify({ sites: siteDirs.length, articles: articleCount, issues: issues.length }, null, 2))
for (const issue of issues.slice(0, 120)) console.log('- ' + issue)
if (issues.length > 120) console.log(`... and ${issues.length - 120} more`)
if (issues.length) process.exitCode = 1

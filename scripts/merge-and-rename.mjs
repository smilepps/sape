/**
 * Слияние дублей сайтов и переименование под тематики.
 * Запуск: node scripts/merge-and-rename.mjs
 *
 * Фазы:
 *  A. Слияние контента 5 пар-дублей (статьи + i18n-оверлеи), конфликты slug → суффикс -alt.
 *  B. Поле topic в site.json продакшн-сайтов (content/sites + sites).
 *  C. Удаление дублей: content/sites, sites/, layouts, CSS, favicon.
 *  D. Переименование: sites/<slug> → sites/<topic>, layouts, CSS.
 *  E. Caddyfile: убрать блоки удалённых доменов, поправить docroot.
 *  F. config.json: карта домен → тематика.
 */
import { readdirSync, readFileSync, writeFileSync, existsSync, renameSync, rmSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const CONTENT = join(ROOT, 'content', 'sites')
const SITES = join(ROOT, 'sites')
const LAYOUTS = join(ROOT, 'layouts')
const CSS_DIR = join(ROOT, 'public', 'styles', 'sites')

const log = (...a) => console.log(...a)

// Пары: from (удаляем) → to (выживший), topic
const PAIRS = [
  { from: 'web-hosting.ru', to: 'cloud-hosting.com', topic: 'hosting' },
  { from: 'real-estate-rent.com', to: 'nedvizhimost-gid.ru', topic: 'real-estate' },
  { from: 'remont-kvartir.ru', to: 'home-repair.com', topic: 'remont' },
  { from: 'stroy-materialy.ru', to: 'building-supplies.com', topic: 'stroy' },
  { from: 'puti-putevki.ru', to: 'travel-guide.com', topic: 'travel' },
]

// Домен → тематика (продакшн)
const TOPICS = {
  'avto-blog.ru': 'avto',
  'bio.com': 'bio',
  'building-supplies.com': 'stroy',
  'cloud-hosting.com': 'hosting',
  'dwsads.localhost': 'diy',
  'home-repair.com': 'remont',
  'nedvizhimost-gid.ru': 'real-estate',
  'travel-guide.com': 'travel',
  'web-smile.ru': 'tech',
  'xn----htbkafun0adjt5i.xn--p1ai': 'interior',
}

// sites/<slug> → sites/<topic>
const SITES_TREE = {
  'avto-blog': 'avto',
  'bio': 'bio',
  'building-supplies': 'stroy',
  'cloud-hosting': 'hosting',
  'dwsads': 'diy',
  'home': 'interior',
  'home-repair': 'remont',
  'nedvizhimost-gid': 'real-estate',
  'technology': 'tech',
  'travel-guide': 'travel',
}
const SITES_DELETE = ['web-hosting', 'real-estate-rent', 'remont-kvartir', 'stroy-materialy', 'puti-putevki']

// layouts/<old> → layouts/<new>
const LAYOUTS_RENAME = {
  'site-avto-blog-ru.vue': 'topic-avto.vue',
  'site-bio-com.vue': 'topic-bio.vue',
  'site-building-supplies-com.vue': 'topic-stroy.vue',
  'site-cloud-hosting-com.vue': 'topic-hosting.vue',
  'site-dwsads-localhost.vue': 'topic-diy.vue',
  'site-home-repair-com.vue': 'topic-remont.vue',
  'site-nedvizhimost-gid-ru.vue': 'topic-real-estate.vue',
  'site-travel-guide-com.vue': 'topic-travel.vue',
  'site-web-smile-ru.vue': 'topic-tech.vue',
  'site-xn-htbkafun0adjt5i-xn-p1ai.vue': 'topic-interior.vue',
}
const LAYOUTS_DELETE = [
  'site-puti-putevki-ru.vue', 'site-real-estate-rent-com.vue',
  'site-remont-kvartir-ru.vue', 'site-stroy-materialy-ru.vue', 'site-web-hosting-ru.vue',
]

// CSS/<old> → CSS/<new>
const CSS_RENAME = {
  'avto-blog.ru.css': 'avto.css',
  'bio.com.css': 'bio.css',
  'building-supplies.com.css': 'stroy.css',
  'cloud-hosting.com.css': 'hosting.css',
  'dwsads.localhost.css': 'diy.css',
  'home-repair.com.css': 'remont.css',
  'nedvizhimost-gid.ru.css': 'real-estate.css',
  'travel-guide.com.css': 'travel.css',
  'web-smile.ru.css': 'tech.css',
  'xn-htbkafun0adjt5i-xn-p1ai.css': 'interior.css',
}
const CSS_DELETE = [
  'puti-putevki.ru.css', 'real-estate-rent.com.css',
  'remont-kvartir.ru.css', 'stroy-materialy.ru.css', 'web-hosting.ru.css',
]

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'))
const writeJson = (p, o) => writeFileSync(p, JSON.stringify(o, null, 2) + '\n', 'utf8')

// --- Фаза A: слияние контента -------------------------------------------------
const renamedSlugs = new Map() // "from|oldSlug" -> newSlug
for (const { from, to } of PAIRS) {
  const fromDir = join(CONTENT, from)
  const toDir = join(CONTENT, to)
  if (!existsSync(fromDir)) { log(`A: ${from} — нет каталога, пропуск`); continue }
  mkdirSync(join(toDir, 'articles'), { recursive: true })

  const existing = new Set(
    readdirSync(join(toDir, 'articles')).filter((f) => f.endsWith('.json'))
      .map((f) => readJson(join(toDir, 'articles', f)).slug)
  )

  let copied = 0, renamed = 0, skipped = 0
  for (const file of readdirSync(join(fromDir, 'articles')).filter((f) => f.endsWith('.json'))) {
    const art = readJson(join(fromDir, 'articles', file))
    if (!art?.slug) { skipped++; continue }
    let slug = art.slug
    if (existing.has(slug)) {
      let alt = `${slug}-alt`
      let n = 2
      while (existing.has(alt)) alt = `${slug}-alt${n++}`
      log(`A: конфликт slug "${slug}" (${from} → ${to}) → "${alt}"`)
      renamedSlugs.set(`${from}|${slug}`, alt)
      art.slug = alt
      slug = alt
      renamed++
    }
    existing.add(slug)
    writeJson(join(toDir, 'articles', `${slug}.json`), art)
    copied++
  }

  // Слияние i18n-оверлеев (у удаляемого сайта только ru)
  const fromI18n = join(fromDir, 'i18n')
  if (existsSync(fromI18n)) {
    for (const f of readdirSync(fromI18n).filter((x) => x.endsWith('.json'))) {
      const lang = f.replace(/\.json$/, '')
      const dict = readJson(join(fromI18n, f))
      const toDictPath = join(toDir, 'i18n', f)
      const toDict = existsSync(toDictPath) ? readJson(toDictPath) : { lang }
      toDict.articles = toDict.articles || {}
      let merged = 0
      for (const [slug, entry] of Object.entries(dict.articles || {})) {
        const target = renamedSlugs.get(`${from}|${slug}`) || slug
        if (toDict.articles[target]) continue // выживший приоритет
        toDict.articles[target] = entry
        merged++
      }
      mkdirSync(join(toDir, 'i18n'), { recursive: true })
      writeJson(toDictPath, toDict)
      log(`A: ${from} i18n/${f} → ${to}: добавлено ${merged} записей`)
    }
  }
  log(`A: ${from} → ${to}: статей ${copied} (переименовано ${renamed}), пропущено ${skipped}`)
}

// Внутренние ссылки не переписываем: старый slug всегда остаётся на сайте-
// выжившем (конфликт возможен только если он там есть), ссылки валидны.

// --- Фаза B: поле topic -------------------------------------------------------
for (const [domain, topic] of Object.entries(TOPICS)) {
  const p = join(CONTENT, domain, 'site.json')
  if (!existsSync(p)) { log(`B: ${domain} — нет site.json`); continue }
  const site = readJson(p)
  if (site.topic !== topic) { site.topic = topic; writeJson(p, site); log(`B: ${domain} → topic=${topic}`) }
}

// --- Фаза C: удаление дублей ---------------------------------------------------
const deletedDomains = PAIRS.map((p) => p.from)
for (const d of deletedDomains) {
  rmSync(join(CONTENT, d), { recursive: true, force: true })
  for (const fav of [join(ROOT, 'public', 'favicons', `${d}.svg`), join(ROOT, 'public', 'assets', 'favicons', `${d}.svg`)]) {
    rmSync(fav, { force: true })
  }
  log(`C: удалён контент и favicon ${d}`)
}
for (const s of SITES_DELETE) {
  rmSync(join(SITES, s), { recursive: true, force: true })
  log(`C: удалён sites/${s}`)
}
for (const l of LAYOUTS_DELETE) {
  rmSync(join(LAYOUTS, l), { force: true })
  log(`C: удалён layouts/${l}`)
}
for (const c of CSS_DELETE) {
  rmSync(join(CSS_DIR, c), { force: true })
  log(`C: удалён styles/sites/${c}`)
}

// --- Фаза D: переименование ----------------------------------------------------
for (const [oldName, newName] of Object.entries(SITES_TREE)) {
  if (oldName === newName) continue
  const from = join(SITES, oldName)
  const to = join(SITES, newName)
  if (!existsSync(from)) { log(`D: sites/${oldName} — нет`); continue }
  renameSync(from, to)
  // topic в site.json дерева sites
  const sp = join(to, 'site.json')
  if (existsSync(sp)) {
    const site = readJson(sp)
    const topic = Object.entries(TOPICS).find(([, t]) => t === newName)?.[0]
    if (topic && site.topic !== topic) { site.topic = topic; writeJson(sp, site) }
  }
  log(`D: sites/${oldName} → sites/${newName}`)
}
// topic для sites/bio (домен bio.com)
{
  const sp = join(SITES, 'bio', 'site.json')
  if (existsSync(sp)) { const s = readJson(sp); if (s.topic !== 'bio') { s.topic = 'bio'; writeJson(sp, s) } }
}

for (const [oldName, newName] of Object.entries(LAYOUTS_RENAME)) {
  const from = join(LAYOUTS, oldName)
  if (!existsSync(from)) { log(`D: layouts/${oldName} — нет`); continue }
  let src = readFileSync(from, 'utf8')
  // Обновить ссылку на CSS: /styles/sites/<старое>.css → /styles/sites/<новое>.css
  for (const [oldCss, newCss] of Object.entries(CSS_RENAME)) {
    if (src.includes(`/styles/sites/${oldCss}`)) {
      src = src.split(`/styles/sites/${oldCss}`).join(`/styles/sites/${newCss}`)
    }
  }
  writeFileSync(join(LAYOUTS, newName), src, 'utf8')
  rmSync(from, { force: true })
  log(`D: layouts/${oldName} → layouts/${newName}`)
}
for (const [oldName, newName] of Object.entries(CSS_RENAME)) {
  const from = join(CSS_DIR, oldName)
  if (!existsSync(from)) { log(`D: styles/sites/${oldName} — нет`); continue }
  renameSync(from, join(CSS_DIR, newName))
  log(`D: styles/sites/${oldName} → ${newName}`)
}

// --- Фаза E: Caddyfile ----------------------------------------------------------
{
  const cf = join(ROOT, 'Caddyfile')
  let src = readFileSync(cf, 'utf8')
  // Удалить блоки доменов
  for (const d of deletedDomains) {
    const escaped = d.replace(/\./g, '\\.')
    const re = new RegExp(`\\r?\\n${escaped}(:80)? \\{[\\s\\S]*?\\r?\\n\\}\\r?\\n`, 'g')
    const before = src
    src = src.replace(re, '\n')
    if (before !== src) log(`E: Caddyfile — удалён блок ${d}`)
    else log(`E: Caddyfile — блок ${d} не найден!`)
  }
  // docroot: sites/technology → sites/tech, sites/home → sites/interior
  src = src.split('/app/sites/technology').join('/app/sites/tech')
  src = src.split('/app/sites/home').join('/app/sites/interior')
  src = src.replace(/\n{3,}/g, '\n\n')
  writeFileSync(cf, src, 'utf8')
}

// --- Фаза F: config.json ---------------------------------------------------------
{
  const p = join(ROOT, 'config.json')
  const cfg = readJson(p)
  cfg.topics = { ...TOPICS }
  writeJson(p, cfg)
  log('F: config.json — добавлена карта topics')
}

log('Готово.')

/**
 * Перенос файлов data/ в PostgreSQL: article-stats.json, faq.json, pages.json,
 * keywords/*.json + живые счётчики из volume-ов likes/views (tmp-vol-*).
 * Старые slug сопоставляются с текущими сайтами по хосту.
 * Запуск: node scripts/db-migrate-data-files.mjs [--dry]
 */
import pg from 'pg'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const DRY = process.argv.includes('--dry')
const client = new pg.Client({
  connectionString: process.env.DATABASE_URL || 'postgresql://sape:sape@127.0.0.1:5433/sape',
})
await client.connect()

const q = async (sql, params) => (await client.query(sql, params)).rows
const run = async (sql, params) => {
  if (DRY) { console.log(`[dry] ${sql.split('\n')[0]} ${JSON.stringify(params || [])}`); return }
  await client.query(sql, params)
}

// ---------- 1. Таблицы ----------
await run(`CREATE TABLE IF NOT EXISTS article_stats (
  id serial PRIMARY KEY,
  site_id integer NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  slug varchar(200) NOT NULL,
  likes integer NOT NULL DEFAULT 0,
  dislikes integer NOT NULL DEFAULT 0,
  views integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (site_id, slug)
)`)
await run(`CREATE TABLE IF NOT EXISTS site_faq (
  id serial PRIMARY KEY,
  site_id integer NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  question text NOT NULL,
  answer text NOT NULL,
  position integer NOT NULL DEFAULT 0
)`)
await run(`CREATE TABLE IF NOT EXISTS site_pages (
  id serial PRIMARY KEY,
  site_id integer NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  page_key varchar(50) NOT NULL,
  data jsonb NOT NULL,
  UNIQUE (site_id, page_key)
)`)
await run(`CREATE TABLE IF NOT EXISTS site_keywords (
  id serial PRIMARY KEY,
  site_id integer NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  query text NOT NULL,
  cluster varchar(100),
  intent varchar(200),
  angle varchar(300),
  words integer,
  question text
)`)
await run('CREATE INDEX IF NOT EXISTS idx_site_faq_site ON site_faq (site_id, position)')
await run('CREATE INDEX IF NOT EXISTS idx_site_keywords_site ON site_keywords (site_id)')
console.log('Таблицы созданы.')

// ---------- 2. Карта старых slug → текущие хосты ----------
const SLUG_TO_HOST = {
  technology: 'web-smile.ru',
  dwsads: 'dwsads.localhost',
  bio: 'bio.com',
  home: 'xn----htbkafun0adjt5i.xn--p1ai', // «Тихий дом» — интерьерный журнал
  'finance-loans': null, // сайта больше нет
}
const siteIds = {}
for (const host of Object.values(SLUG_TO_HOST)) {
  if (!host || siteIds[host]) continue
  const rows = await q('SELECT id FROM sites WHERE host = $1', [host])
  siteIds[host] = rows[0]?.id ?? null
  if (!siteIds[host]) console.log(`ВНИМАНИЕ: сайт ${host} не найден в БД`)
}
const sid = (slug) => {
  const host = SLUG_TO_HOST[slug]
  return host ? siteIds[host] : null
}

// ---------- 3. article-stats.json ----------
const statsFile = path.join(ROOT, 'data', 'article-stats.json')
if (fs.existsSync(statsFile)) {
  const stats = JSON.parse(fs.readFileSync(statsFile, 'utf8'))
  let n = 0
  for (const [slug, arts] of Object.entries(stats)) {
    const siteId = sid(slug)
    if (!siteId) { console.log(`article-stats: пропущен сайт "${slug}" (нет в БД)`); continue }
    for (const [artSlug, c] of Object.entries(arts)) {
      await run(
        `INSERT INTO article_stats (site_id, slug, likes, dislikes, views)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (site_id, slug) DO UPDATE SET
           likes = GREATEST(article_stats.likes, EXCLUDED.likes),
           dislikes = GREATEST(article_stats.dislikes, EXCLUDED.dislikes),
           views = GREATEST(article_stats.views, EXCLUDED.views),
           updated_at = now()`,
        [siteId, artSlug, c.likes || 0, c.dislikes || 0, c.views || 0]
      )
      n++
    }
  }
  console.log(`article-stats.json: перенесено ${n} записей.`)
}

// ---------- 4. Живые счётчики из volume-ов (likes/, views/) ----------
// Данные volume-ов скопированы в tmp-vol-likes / tmp-vol-views (docker cp).
for (const [dir, col] of [['tmp-vol-likes', 'likes'], ['tmp-vol-views', 'views']]) {
  const full = path.join(ROOT, dir)
  if (!fs.existsSync(full)) continue
  for (const f of fs.readdirSync(full).filter((x) => x.endsWith('.json'))) {
    const host = f.replace(/\.json$/, '')
    let siteId = siteIds[host]
    if (!siteId) {
      const rows = await q('SELECT id FROM sites WHERE host = $1', [host])
      siteId = rows[0]?.id ?? null
      siteIds[host] = siteId
    }
    if (!siteId) { console.log(`${dir}: сайт ${host} не найден, пропущен`); continue }
    const data = JSON.parse(fs.readFileSync(path.join(full, f), 'utf8'))
    for (const [slug, value] of Object.entries(data)) {
      // Живое значение важнее устаревшего снапшота article-stats.json → перезаписываем.
      await run(
        `INSERT INTO article_stats (site_id, slug, ${col})
         VALUES ($1, $2, $3)
         ON CONFLICT (site_id, slug) DO UPDATE SET ${col} = EXCLUDED.${col}, updated_at = now()`,
        [siteId, slug, value]
      )
    }
    console.log(`${dir}/${f}: ${Object.keys(data).length} записей → ${host}`)
  }
}

// ---------- 5. faq.json → site_faq ----------
const faqFile = path.join(ROOT, 'data', 'faq.json')
if (fs.existsSync(faqFile)) {
  const faq = JSON.parse(fs.readFileSync(faqFile, 'utf8'))
  for (const [slug, items] of Object.entries(faq.sites || {})) {
    const siteId = sid(slug)
    if (!siteId) { console.log(`faq: пропущен сайт "${slug}"`); continue }
    await run('DELETE FROM site_faq WHERE site_id = $1', [siteId])
    let faqPos = 0
    for (const item of items) {
      // Пропускаем строку-примечание, если она просочилась в список.
      if (!item || !item.question || !item.answer) continue
      await run('INSERT INTO site_faq (site_id, question, answer, position) VALUES ($1, $2, $3, $4)', [siteId, item.question, item.answer, faqPos++])
    }
    console.log(`faq: ${slug} → site_id ${siteId}, ${items.length} вопросов.`)
  }
}

// ---------- 6. pages.json → site_pages ----------
const pagesFile = path.join(ROOT, 'data', 'pages.json')
if (fs.existsSync(pagesFile)) {
  const pages = JSON.parse(fs.readFileSync(pagesFile, 'utf8'))
  for (const [slug, sitePages] of Object.entries(pages.sites || {})) {
    const siteId = sid(slug)
    if (!siteId) { console.log(`pages: пропущен сайт "${slug}"`); continue }
    for (const [pageKey, data] of Object.entries(sitePages)) {
      if (pageKey === 'note') continue
      await run(
        `INSERT INTO site_pages (site_id, page_key, data) VALUES ($1, $2, $3::jsonb)
         ON CONFLICT (site_id, page_key) DO UPDATE SET data = EXCLUDED.data`,
        [siteId, pageKey, JSON.stringify(data)]
      )
    }
    console.log(`pages: ${slug} → site_id ${siteId}, страницы: ${Object.keys(sitePages).filter((k) => k !== 'note').join(', ')}`)
  }
}

// ---------- 7. keywords/*.json → site_keywords ----------
const kwDir = path.join(ROOT, 'data', 'keywords')
if (fs.existsSync(kwDir)) {
  for (const f of fs.readdirSync(kwDir).filter((x) => x.endsWith('.json'))) {
    const slug = f.replace(/\.json$/, '')
    const siteId = sid(slug)
    if (!siteId) { console.log(`keywords: пропущен сайт "${slug}"`); continue }
    const data = JSON.parse(fs.readFileSync(path.join(kwDir, f), 'utf8'))
    const items = data.keywords || []
    await run('DELETE FROM site_keywords WHERE site_id = $1', [siteId])
    for (const k of items) {
      if (!k || !k.query) continue
      await run(
        'INSERT INTO site_keywords (site_id, query, cluster, intent, angle, words, question) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [siteId, k.query, k.cluster || null, k.intent || null, k.angle || null, k.words || null, k.question || null]
      )
    }
    console.log(`keywords: ${slug} → site_id ${siteId}, ${items.length} запросов.`)
  }
}

// ---------- 8. Итог ----------
const summary = await q(`
  SELECT
    (SELECT count(*) FROM article_stats)::int AS stats,
    (SELECT count(*) FROM site_faq)::int AS faq,
    (SELECT count(*) FROM site_pages)::int AS pages,
    (SELECT count(*) FROM site_keywords)::int AS keywords
`)
console.log('ИТОГО в БД:', JSON.stringify(summary[0]))
await client.end()

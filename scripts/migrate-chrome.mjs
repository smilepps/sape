// Вынос хромы site.json + i18n-overlays (без articles) в PostgreSQL.
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import pg from 'pg'

const ROOT = 'C:/ml/sape'
const CONTENT = `${ROOT}/content/sites`
const SUPPORTED_LANGS = ['en', 'ru', 'es', 'de', 'fr', 'zh', 'ja', 'uk', 'ko', 'pt', 'bn', 'it', 'fa', 'cs', 'zh-hk', 'pl']
const CHROME_ONLY = ['site', 'categories', 'groups', 'navSections', 'lang', 'common', 'ui', 'heroKicker', 'heroTitle', 'heroText']

const c = new pg.Client({ connectionString: process.env.DATABASE_URL || 'postgresql://sape:sape@127.0.0.1:5433/sape' })
await c.connect()

const sites = (await c.query('SELECT id, host FROM sites ORDER BY host')).rows
let chromeCount = 0, i18nCount = 0

for (const { id, host } of sites) {
  const siteDir = join(CONTENT, host)
  const basePath = join(siteDir, 'site.json')
  if (!existsSync(basePath)) { console.log('skip (no site.json on disk):', host); continue }

  const base = JSON.parse(readFileSync(basePath, 'utf8'))
  await c.query('INSERT INTO site_chrome (site_id, data) VALUES ($1, $2::jsonb) ON CONFLICT (site_id) DO UPDATE SET data = EXCLUDED.data', [id, JSON.stringify(base)])
  chromeCount++

  const i18nDir = join(siteDir, 'i18n')
  if (existsSync(i18nDir)) {
    for (const f of readdirSync(i18nDir).filter((f) => f.endsWith('.json'))) {
      const lang = f.replace(/\.json$/, '')
      if (!SUPPORTED_LANGS.includes(lang)) continue
      let dict
      try { dict = JSON.parse(readFileSync(join(i18nDir, f), 'utf8')) } catch { continue }
      // храним хрому-overlay БЕЗ articles (статьи — в article_translations)
      const overlay = {}
      for (const [k, v] of Object.entries(dict)) if (k !== 'articles') overlay[k] = v
      await c.query('INSERT INTO site_i18n (site_id, lang, data) VALUES ($1, $2, $3::jsonb) ON CONFLICT (site_id, lang) DO UPDATE SET data = EXCLUDED.data', [id, lang, JSON.stringify(overlay)])
      i18nCount++
    }
  }
}

await c.end()
console.log(`site_chrome=${chromeCount} site_i18n=${i18nCount} sites=${sites.length}`)
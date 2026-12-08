import { defineEventHandler } from 'h3'
import { normalizeHost, siteIdForHost } from '../utils/site-db'
import { dbQuery, dbQueryOne } from '../utils/db'

function escapeXml(str: string) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function formatLastmod(value: unknown) {
  if (!value) return ''
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  const match = String(value).match(/^\d{4}-\d{2}-\d{2}/)
  return match ? match[0] : ''
}

export default defineEventHandler(async (event) => {
  const host = event.node.req.headers.host
  const hostname = normalizeHost(String(host || ''))
  const protocol = event.node.req.headers['x-forwarded-proto'] || 'https'
  const baseUrl = `${protocol}://${hostname}`

  const siteRow = await dbQueryOne<{ id: number }>('SELECT id FROM sites WHERE host = $1', [hostname])
  const chrome = siteRow
    ? await dbQueryOne<{ data: any }>('SELECT data FROM site_chrome WHERE site_id = $1', [siteRow.id])
    : null
  const siteJson = chrome?.data || null

  const urls: string[] = []

  // Homepage
  urls.push(`  <url><loc>${escapeXml(baseUrl + '/')}</loc><changefreq>daily</changefreq><priority>1.0</priority></url>`)

  // Catalog
  urls.push(`  <url><loc>${escapeXml(baseUrl + '/catalog')}</loc><changefreq>daily</changefreq><priority>0.8</priority></url>`)

  // Static pages
  for (const page of ['about', 'author', 'contacts', 'faq', 'privacy']) {
    urls.push(`  <url><loc>${escapeXml(baseUrl + '/' + page)}</loc><changefreq>monthly</changefreq><priority>0.5</priority></url>`)
  }

  // Categories
  const categories = siteJson?.categories || []
  for (const cat of categories) {
    if (cat.id) {
      urls.push(`  <url><loc>${escapeXml(baseUrl + '/category/' + encodeURIComponent(cat.id))}</loc><changefreq>weekly</changefreq><priority>0.7</priority></url>`)
    }
  }

  // Articles (из PostgreSQL)
  if (siteRow) {
    const articles = await dbQuery<{ slug: string; modified_at: string | null; published_at: string | null }[]>(
      `SELECT p.slug, a.modified_at, a.published_at
       FROM article_publications p
       JOIN articles a ON a.id = p.article_id
       WHERE p.site_id = $1
       ORDER BY p.slug`,
      [siteRow.id]
    )
    for (const article of articles) {
      const lastmod = article.modified_at || article.published_at
      const lastmodValue = formatLastmod(lastmod)
      const lastmodXml = lastmodValue ? `<lastmod>${lastmodValue}</lastmod>` : ''
      urls.push(`  <url><loc>${escapeXml(baseUrl + '/article/' + article.slug)}</loc>${lastmodXml}<changefreq>monthly</changefreq><priority>0.9</priority></url>`)
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`

  event.node.res.setHeader('content-type', 'application/xml; charset=utf-8')
  event.node.res.setHeader('cache-control', 'public, max-age=3600')
  return xml
})
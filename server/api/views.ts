import { defineEventHandler, getQuery, readBody, createError } from 'h3'
import { dbQueryOne } from '../utils/db'
import { siteIdForHost } from '../utils/site-db'

export default defineEventHandler(async (event) => {
  const host = String(event.node.req.headers.host || '').split(':')[0].toLowerCase()
  const method = event.node.req.method
  const siteId = await siteIdForHost(host)

  if (method === 'GET') {
    const query = getQuery(event)
    const slug = String(query.slug || '')
    if (!siteId) return { views: 0, total: 0 }
    const row = slug
      ? await dbQueryOne<{ views: number; total: number }>(
          `SELECT COALESCE(st.views, 0)::int AS views,
                  (SELECT COALESCE(SUM(s2.views), 0)::int FROM article_stats s2 WHERE s2.site_id = $1) AS total
             FROM article_stats st
            WHERE st.site_id = $1 AND st.slug = $2`,
          [siteId, slug],
        )
      : await dbQueryOne<{ views: number; total: number }>(
          'SELECT 0::int AS views, COALESCE(SUM(views), 0)::int AS total FROM article_stats WHERE site_id = $1',
          [siteId],
        )
    return { views: row?.views || 0, total: row?.total || 0 }
  }

  if (method === 'POST') {
    const body = await readBody(event)
    const slug = String(body.slug || '')
    if (!slug) throw createError({ statusCode: 400, statusMessage: 'slug required' })
    // Сайт без записи в БД (локальный файловый fallback) — просто не считаем просмотры.
    if (!siteId) return { views: 0, total: 0 }

    // Один запрос: upsert + новое значение + итог по сайту.
    const row = await dbQueryOne<{ views: number; total: number }>(
      `WITH up AS (
         INSERT INTO article_stats (site_id, slug, views)
         VALUES ($1, $2, 1)
         ON CONFLICT (site_id, slug) DO UPDATE
           SET views = article_stats.views + 1, updated_at = now()
         RETURNING views
       )
       SELECT (SELECT views FROM up)::int AS views,
              (SELECT COALESCE(SUM(views), 0)::int FROM article_stats WHERE site_id = $1) AS total`,
      [siteId, slug],
    )
    return { views: row?.views || 0, total: row?.total || 0 }
  }

  throw createError({ statusCode: 405, statusMessage: 'Method not allowed' })
})
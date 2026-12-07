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
    if (!siteId) return { likes: 0, total: 0 }
    const row = slug
      ? await dbQueryOne<{ likes: number; total: number }>(
          `SELECT COALESCE(st.likes, 0)::int AS likes,
                  (SELECT COALESCE(SUM(s2.likes), 0)::int FROM article_stats s2 WHERE s2.site_id = $1) AS total
             FROM article_stats st
            WHERE st.site_id = $1 AND st.slug = $2`,
          [siteId, slug],
        )
      : await dbQueryOne<{ likes: number; total: number }>(
          'SELECT 0::int AS likes, COALESCE(SUM(likes), 0)::int AS total FROM article_stats WHERE site_id = $1',
          [siteId],
        )
    return { likes: row?.likes || 0, total: row?.total || 0 }
  }

  if (method === 'POST') {
    const body = await readBody(event)
    const slug = String(body.slug || '')
    const action = String(body.action || 'like') // 'like' or 'unlike'
    if (!slug) throw createError({ statusCode: 400, statusMessage: 'slug required' })
    if (!siteId) throw createError({ statusCode: 404, statusMessage: 'site not found' })

    const delta = action === 'unlike' ? -1 : 1
    // Один запрос: upsert + новое значение + итог по сайту.
    const row = await dbQueryOne<{ likes: number; total: number }>(
      `WITH up AS (
         INSERT INTO article_stats (site_id, slug, likes)
         VALUES ($1, $2, GREATEST($3, 0))
         ON CONFLICT (site_id, slug) DO UPDATE
           SET likes = GREATEST(article_stats.likes + $3, 0), updated_at = now()
         RETURNING likes
       )
       SELECT (SELECT likes FROM up)::int AS likes,
              (SELECT COALESCE(SUM(likes), 0)::int FROM article_stats WHERE site_id = $1) AS total`,
      [siteId, slug, delta],
    )
    return { likes: row?.likes || 0, total: row?.total || 0 }
  }

  throw createError({ statusCode: 405, statusMessage: 'Method not allowed' })
})
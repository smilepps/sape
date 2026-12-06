import { defineEventHandler, getQuery, readBody, createError } from 'h3'
import { dbQuery, dbQueryOne } from '../utils/db'

async function siteIdByHost(host: string): Promise<number | null> {
  const row = await dbQueryOne<{ id: number }>('SELECT id FROM sites WHERE host = $1', [host])
  return row?.id ?? null
}

export default defineEventHandler(async (event) => {
  const host = String(event.node.req.headers.host || '').split(':')[0].toLowerCase()
  const method = event.node.req.method
  const siteId = await siteIdByHost(host)

  if (method === 'GET') {
    const query = getQuery(event)
    const slug = String(query.slug || '')
    if (!siteId) return { likes: 0, total: 0 }
    const row = slug
      ? await dbQueryOne<{ likes: number }>(
          'SELECT likes FROM article_stats WHERE site_id = $1 AND slug = $2',
          [siteId, slug]
        )
      : null
    const totals = await dbQueryOne<{ total: number }>(
      'SELECT COALESCE(SUM(likes), 0)::int AS total FROM article_stats WHERE site_id = $1',
      [siteId]
    )
    return { likes: row?.likes || 0, total: totals?.total || 0 }
  }

  if (method === 'POST') {
    const body = await readBody(event)
    const slug = String(body.slug || '')
    const action = String(body.action || 'like') // 'like' or 'unlike'
    if (!slug) throw createError({ statusCode: 400, statusMessage: 'slug required' })
    if (!siteId) throw createError({ statusCode: 404, statusMessage: 'site not found' })

    const delta = action === 'unlike' ? -1 : 1
    await dbQuery(
      `INSERT INTO article_stats (site_id, slug, likes)
       VALUES ($1, $2, GREATEST($3, 0))
       ON CONFLICT (site_id, slug) DO UPDATE
         SET likes = GREATEST(article_stats.likes + $3, 0), updated_at = now()`,
      [siteId, slug, delta]
    )
    const row = await dbQueryOne<{ likes: number }>(
      'SELECT likes FROM article_stats WHERE site_id = $1 AND slug = $2',
      [siteId, slug]
    )
    const totals = await dbQueryOne<{ total: number }>(
      'SELECT COALESCE(SUM(likes), 0)::int AS total FROM article_stats WHERE site_id = $1',
      [siteId]
    )
    return { likes: row?.likes || 0, total: totals?.total || 0 }
  }

  throw createError({ statusCode: 405, statusMessage: 'Method not allowed' })
})

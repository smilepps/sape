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
    if (!siteId) return { views: 0, total: 0 }
    const row = slug
      ? await dbQueryOne<{ views: number }>(
          'SELECT views FROM article_stats WHERE site_id = $1 AND slug = $2',
          [siteId, slug]
        )
      : null
    const totals = await dbQueryOne<{ total: number }>(
      'SELECT COALESCE(SUM(views), 0)::int AS total FROM article_stats WHERE site_id = $1',
      [siteId]
    )
    return { views: row?.views || 0, total: totals?.total || 0 }
  }

  if (method === 'POST') {
    const body = await readBody(event)
    const slug = String(body.slug || '')
    if (!slug) throw createError({ statusCode: 400, statusMessage: 'slug required' })
    if (!siteId) throw createError({ statusCode: 404, statusMessage: 'site not found' })

    await dbQuery(
      `INSERT INTO article_stats (site_id, slug, views)
       VALUES ($1, $2, 1)
       ON CONFLICT (site_id, slug) DO UPDATE
         SET views = article_stats.views + 1, updated_at = now()`,
      [siteId, slug]
    )
    const row = await dbQueryOne<{ views: number }>(
      'SELECT views FROM article_stats WHERE site_id = $1 AND slug = $2',
      [siteId, slug]
    )
    const totals = await dbQueryOne<{ total: number }>(
      'SELECT COALESCE(SUM(views), 0)::int AS total FROM article_stats WHERE site_id = $1',
      [siteId]
    )
    return { views: row?.views || 0, total: totals?.total || 0 }
  }

  throw createError({ statusCode: 405, statusMessage: 'Method not allowed' })
})

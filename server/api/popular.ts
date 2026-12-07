import { defineEventHandler, getQuery } from 'h3'
import { dbQuery } from '../utils/db'
import { normalizeHost, siteIdForHost } from '../utils/site-db'

export default defineEventHandler(async (event) => {
  const host = normalizeHost(String(event.node.req.headers.host || ''))
  const query = getQuery(event)
  const sort = String(query.sort || 'likes') // 'likes' or 'views'
  const limit = Math.min(50, Math.max(1, parseInt(String(query.limit || '10'), 10) || 10))

  const siteId = await siteIdForHost(host)
  if (!siteId) return { articles: [], tags: [], sort }

  // Один запрос: статьи + перевод + статистика через LEFT JOIN.
  const rows = await dbQuery(
    `SELECT p.slug,
            tr.title,
            a.category,
            a.category_label,
            COALESCE(st.views, 0)::int AS views,
            COALESCE(st.likes, 0)::int AS likes,
            COALESCE((SELECT json_agg(tg.tag ORDER BY tg.position)
                        FROM article_tags tg WHERE tg.article_id = a.id), '[]'::json) AS tags
       FROM article_publications p
       JOIN articles a ON a.id = p.article_id
       LEFT JOIN article_translations tr ON tr.article_id = a.id
       LEFT JOIN article_stats st ON st.site_id = p.site_id AND st.slug = p.slug
      WHERE p.site_id = $1
      ORDER BY p.slug`,
    [siteId],
  )

  const articles = rows.map((r: any) => ({
    slug: String(r.slug || ''),
    title: r.title || r.slug,
    category: r.category || '',
    categoryLabel: r.category_label || '',
    tags: Array.isArray(r.tags) ? r.tags : [],
    likes: Number(r.likes) || 0,
    views: Number(r.views) || 0,
  }))

  articles.sort(sort === 'views'
    ? (a, b) => b.views - a.views || b.likes - a.likes
    : (a, b) => b.likes - a.likes || b.views - a.views)

  const tagCount: Record<string, number> = {}
  for (const a of articles) {
    for (const t of a.tags) tagCount[t] = (tagCount[t] || 0) + 1
  }
  const popularTags = Object.entries(tagCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([tag, count]) => ({ tag, count }))

  return { articles: articles.slice(0, limit), tags: popularTags, sort }
})
import { dbQuery } from './db'
import { normalizeHost, siteIdForHost } from './site-db'

export async function getPopular(hostRaw: string, opts: { sort?: string; limit?: number; type?: string } = {}) {
  const host = normalizeHost(String(hostRaw || ''))
  const sort = String(opts.sort || 'likes') // 'likes' or 'views'
  const limit = Math.min(50, Math.max(1, parseInt(String(opts.limit || '10'), 10) || 10))
  const type = String(opts.type || '') // 'review', 'guide', 'news' (null type), or '' for all

  const siteId = await siteIdForHost(host)
  if (!siteId) return { articles: [], tags: [], sort }

  // Один запрос: статьи + перевод + статистика через LEFT JOIN.
  const rows = await dbQuery(
    `SELECT p.slug,
            tr.title,
            a.category,
            a.category_label,
            a.type,
            COALESCE(st.views, 0)::int AS views,
            COALESCE(st.likes, 0)::int AS likes,
            COALESCE((SELECT json_agg(tg.tag ORDER BY tg.position)
                        FROM article_tags tg WHERE tg.article_id = a.id), '[]'::json) AS tags
           FROM article_publications p
           JOIN articles a ON a.id = p.article_id
           LEFT JOIN article_translations tr ON tr.article_id = a.id
           LEFT JOIN article_stats st ON st.site_id = p.site_id AND st.slug = p.slug
          WHERE p.site_id = $1
            AND ($2 = '' OR a.type = $2 OR ($2 = 'news' AND a.type IS NULL))
          ORDER BY p.slug`,
    [siteId, type],
  )

  const articles = rows.map((r: any) => ({
    slug: String(r.slug || ''),
    title: r.title || r.slug,
    category: r.category || '',
    categoryLabel: r.category_label || '',
    type: r.type || '',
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

  return { articles: articles.slice(0, limit), tags: popularTags, sort, type }
}
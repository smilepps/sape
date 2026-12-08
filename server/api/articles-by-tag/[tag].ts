import { defineEventHandler, getQuery } from 'h3'
import { dbQuery } from '../../utils/db'
import { normalizeHost, siteIdForHost } from '../../utils/site-db'

export default defineEventHandler(async (event) => {
  const tag = String(event.context.params?.tag || '')
  const host = normalizeHost(String(event.node.req.headers.host || ''))
  const query = getQuery(event)
  const limit = Math.min(50, Math.max(1, parseInt(String(query.limit || '20'), 10) || 20))

  const siteId = await siteIdForHost(host)
  if (!siteId || !tag) return { articles: [], tag, total: 0 }

  const rows = await dbQuery(
    `SELECT p.slug,
            tr.title,
            tr.seo_title,
            tr.seo_description,
            tr.excerpt,
            a.category,
            a.category_label,
            a.image_url,
            a.image_alt,
            a.published_at,
            a.modified_at,
            COALESCE(st.views, 0)::int AS views,
            COALESCE(st.likes, 0)::int AS likes,
            COALESCE((SELECT json_agg(tg.tag ORDER BY tg.position)
                        FROM article_tags tg WHERE tg.article_id = a.id), '[]'::json) AS tags
           FROM article_publications p
           JOIN articles a ON a.id = p.article_id
           LEFT JOIN article_translations tr ON tr.article_id = a.id
           LEFT JOIN article_stats st ON st.site_id = p.site_id AND st.slug = p.slug
           JOIN article_tags at ON at.article_id = a.id
          WHERE p.site_id = $1
            AND at.tag = $2
          ORDER BY p.slug`,
    [siteId, tag],
  )

  const articles = rows.map((r: any) => ({
    slug: String(r.slug || ''),
    title: r.title || r.slug,
    seoTitle: r.seo_title || '',
    seoDescription: r.seo_description || '',
    excerpt: r.excerpt || '',
    category: r.category || '',
    categoryLabel: r.category_label || '',
    image: r.image_url || '',
    imageAlt: r.image_alt || '',
    tags: Array.isArray(r.tags) ? r.tags : [],
    likes: Number(r.likes) || 0,
    views: Number(r.views) || 0,
  }))

  return {
    tag,
    total: articles.length,
    articles: articles.slice(0, limit),
  }
})

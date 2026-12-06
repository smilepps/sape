import { defineEventHandler, getQuery } from 'h3'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { normalizeHost } from '../utils/site-loader'
import { loadSiteForHostDb } from '../utils/site-db'

const DATA_DIR = '/app/data'

function readJson(fp: string): any {
  try {
    return JSON.parse(readFileSync(fp, 'utf8'))
  } catch {
    return null
  }
}

async function loadArticleSlugs(host: string): Promise<Array<{ slug: string; title: string; category: string; categoryLabel: string; tags: string[] }>> {
  // Статьи читаются из PostgreSQL, хрома — из файлов (legacy-сводка).
  const { site } = await loadSiteForHostDb(host)
  const translations = site?.articleTranslations || {}

  return Object.entries(translations).map(([slug, a]: [string, any]) => ({
    slug,
    title: a?.title || slug,
    category: a?.category || '',
    categoryLabel: a?.categoryLabel || '',
    tags: Array.isArray(a?.tags) ? a.tags : [],
  }))
}

function loadLikes(host: string): Record<string, number> {
  const fp = join(DATA_DIR, 'likes', `${host.replace(/[^a-z0-9.-]/gi, '_')}.json`)
  return readJson(fp) || {}
}

function loadViews(host: string): Record<string, number> {
  const fp = join(DATA_DIR, 'views', `${host.replace(/[^a-z0-9.-]/gi, '_')}.json`)
  return readJson(fp) || {}
}

export default defineEventHandler(async (event) => {
  const host = normalizeHost(String(event.node.req.headers.host || ''))
  const query = getQuery(event)
  const sort = String(query.sort || 'likes') // 'likes' or 'views'
  const limit = Math.min(50, Math.max(1, parseInt(String(query.limit || '10'))))

  const articles = await loadArticleSlugs(host)
  const likes = loadLikes(host)
  const views = loadViews(host)

  // Merge and sort
  const merged = articles.map(a => ({
    ...a,
    likes: likes[a.slug] || 0,
    views: views[a.slug] || 0,
  }))

  if (sort === 'views') {
    merged.sort((a, b) => b.views - a.views || b.likes - a.likes)
  } else {
    merged.sort((a, b) => b.likes - a.likes || b.views - a.views)
  }

  const top = merged.slice(0, limit)

  // Popular tags
  const tagCount: Record<string, number> = {}
  for (const a of articles) {
    for (const t of a.tags) {
      tagCount[t] = (tagCount[t] || 0) + 1
    }
  }
  const popularTags = Object.entries(tagCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([tag, count]) => ({ tag, count }))

  return { articles: top, tags: popularTags, sort }
})
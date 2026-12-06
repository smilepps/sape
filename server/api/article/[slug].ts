import { defineEventHandler, getQuery, getRequestHost } from 'h3'
import { normalizeLang, normalizeHost, defaultLangForHost } from '../../utils/site-loader'
import { loadArticleForHost } from '../../utils/site-db'

export default defineEventHandler(async (event) => {
  const slug = String(event.context.params?.slug || '')
  const query = getQuery(event)
  const host = normalizeHost(String(query.host || getRequestHost(event, { xForwardedHost: true }) || ''))
  const lang = normalizeLang(String(query.lang || defaultLangForHost(host)), host)
  const { base, translation } = await loadArticleForHost(host, slug, lang)
  return { base, translation }
})
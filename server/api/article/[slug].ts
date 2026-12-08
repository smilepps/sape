import { defineEventHandler, getQuery, getRequestHost } from 'h3'
import { normalizeHost, loadArticleForHost } from '../../utils/site-db'

export default defineEventHandler(async (event) => {
  const slug = String(event.context.params?.slug || '')
  const query = getQuery(event)
  const host = normalizeHost(String(query.host || getRequestHost(event, { xForwardedHost: true }) || ''))
  const { base, translation } = await loadArticleForHost(host, slug)
  return { base, translation }
})

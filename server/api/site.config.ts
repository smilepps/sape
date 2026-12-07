import { createError, defineEventHandler, getHeaders, getQuery } from 'h3'
import { loadSiteForHostDb } from '../utils/site-db'

export default defineEventHandler(async (event) => {
  const headers = getHeaders(event)
  const query = getQuery(event)

  const host = String(query.host || headers.host || '')
  const result = await loadSiteForHostDb(host)

  if (!result.site) {
    throw createError({
      statusCode: 404,
      statusMessage: `Site not found for host: ${host}`,
    })
  }

  return result
})
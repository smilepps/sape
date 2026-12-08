import { defineEventHandler, getQuery } from 'h3'
import { getPopular } from '../utils/popular'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  return getPopular(String(event.node.req.headers.host || ''), {
    sort: query.sort, limit: query.limit, type: query.type,
  })
})
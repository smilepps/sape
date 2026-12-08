import { defineEventHandler, getQuery } from 'h3'
import { $fetch } from 'ofetch'

// Кэш блоков SAPE, чтобы не дёргать php-эндпоинт на каждый SSR-запрос
const cache = new Map<string, { html: string; ts: number }>()
const TTL = 60_000

export default defineEventHandler(async (event) => {
  const q = getQuery(event)
  const host = String(q.host || '')
  const uri = String(q.uri || '/')
  const force = q.force === '1'

  if (!host) {
    return { html: '' }
  }

  const key = `${host}|${uri}`
  const now = Date.now()
  const hit = cache.get(key)
  if (!force && hit && now - hit.ts < TTL) {
    return { html: hit.html }
  }

  let html = ''
  try {
    html = await $fetch<string>('http://caddy:8090/sape-page.php', {
      query: {
        site: 'avto',
        host,
        uri,
        ...(force ? { force: 1 } : {}),
      },
      responseType: 'text',
      timeout: 10_000,
    })
  } catch {
    // SAPE недоступен — блок пустой, страница работает как обычно
    html = ''
  }

  cache.set(key, { html, ts: now })
  return { html }
})
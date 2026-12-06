import { defineEventHandler, getHeaders, getQuery } from 'h3'
import { $fetch } from 'ofetch'

export default defineEventHandler(async (event) => {
  const headers = getHeaders(event)
  const query = getQuery(event)
  const host = headers.host ? headers.host.split(':')[0] : ''
  const userCode = query.user_code as string || ''
  const siteId = query.site_id as string || ''
  const maxLinks = query.max_links as string || '2'

  // Call sape-bridge.php via PHP-FPM (FastCGI) through Caddy or directly
  // We use a local HTTP call to the sape-bridge endpoint proxied by Caddy
  const sapeUrl = `http://php-fpm:9000/sape-bridge.php?user_code=${encodeURIComponent(userCode)}&site_id=${encodeURIComponent(siteId)}&max_links=${encodeURIComponent(maxLinks)}`

  try {
    const html = await $fetch(sapeUrl, { responseType: 'text' })
    return { html, ok: true }
  } catch (err) {
    // Sape bridge unavailable — return empty, don't break the page
    return { html: '', ok: false, error: String(err) }
  }
})

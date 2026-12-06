import { defineEventHandler } from 'h3'

export default defineEventHandler((event) => {
  const host = event.node.req.headers.host
  const hostname = String(host || '').split(':')[0].trim().toLowerCase()
  const protocol = event.node.req.headers['x-forwarded-proto'] || 'https'

  const lines = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    '',
    `Sitemap: ${protocol}://${hostname}/sitemap.xml`,
    '',
  ]

  event.node.res.setHeader('content-type', 'text/plain; charset=utf-8')
  event.node.res.setHeader('cache-control', 'public, max-age=3600')
  return lines.join('\n')
})
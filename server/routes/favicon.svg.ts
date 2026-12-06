import { defineEventHandler, createError } from 'h3'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const FAVICONS_DIR = '/app/public/assets/favicons'

export default defineEventHandler((event) => {
  const host = event.node.req.headers.host
  const hostname = String(host || '').split(':')[0].trim().toLowerCase()

  const candidates = [hostname]

  // Local aliases used during development.
  if (hostname === 'localhost' || hostname === 'bio.localhost' || hostname === '127.0.0.1') {
    candidates.push('bio.com')
  }

  for (const candidate of candidates) {
    const filePath = join(FAVICONS_DIR, `${candidate}.svg`)
    if (existsSync(filePath)) {
      const body = readFileSync(filePath)
      event.node.res.setHeader('content-type', 'image/svg+xml')
      event.node.res.setHeader('cache-control', 'public, max-age=31536000, immutable')
      return body
    }
  }

  throw createError({ statusCode: 404, statusMessage: 'favicon not found' })
})

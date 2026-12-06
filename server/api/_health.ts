export default defineEventHandler((event) => {
  return { ok: true, service: 'nuxt', timestamp: Date.now() }
})

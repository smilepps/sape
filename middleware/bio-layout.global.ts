import { defineNuxtRouteMiddleware, setPageLayout, useRequestHeaders } from '#app'

const BIO_HOSTS = new Set(['bio.com', 'bio.localhost'])

function hostFromRequest(): string {
  if (import.meta.server) {
    const headers = useRequestHeaders(['host'])
    return String(headers.host || '').split(':')[0].toLowerCase()
  }

  if (typeof window !== 'undefined') {
    return window.location.hostname.toLowerCase()
  }

  return ''
}

export default defineNuxtRouteMiddleware(() => {
  if (BIO_HOSTS.has(hostFromRequest())) {
    setPageLayout('bio')
  }
})

import { defineNuxtPlugin, useRequestHeaders, useState } from '#app'
import { langFromCookie } from '../server/utils/site-loader'
import { loadSiteForHostDb } from '../server/utils/site-db'

export default defineNuxtPlugin(async (nuxtApp) => {
  const siteState = useState<any>('site-config', () => null)
  const hostState = useState<string>('site-host', () => '')

  // On the server (SSR) the site config comes from PostgreSQL (articles + chrome).
  // On the client we keep the hydrated value.
  if (import.meta.server) {
    const headers = useRequestHeaders(['host', 'cookie'])
    const host = (headers.host || '').split(':')[0].toLowerCase()
    const lang = langFromCookie(headers.cookie || '', host)
    const result = await loadSiteForHostDb(host, lang)
    siteState.value = result.site
    hostState.value = result.host
  }

  nuxtApp.provide('site', siteState.value)
  nuxtApp.provide('siteHost', hostState.value)
})
import { defineNuxtPlugin, useRequestHeaders, useState } from '#app'
import { loadSiteForHostDb } from '../server/utils/site-db'

export default defineNuxtPlugin(async (nuxtApp) => {
  const siteState = useState<any>('site-config', () => null)
  const hostState = useState<string>('site-host', () => '')
  const topicState = useState<string>('site-topic', () => '')

  // На сервере (SSR) конфиг сайта приходит из PostgreSQL (статьи + хрома).
  // На клиенте используется гидратированное значение.
  if (import.meta.server) {
    const headers = useRequestHeaders(['host'])
    const host = (headers.host || '').split(':')[0].toLowerCase()
    const result = await loadSiteForHostDb(host)
    siteState.value = result.site
    hostState.value = result.host
    topicState.value = result.topic || ''
  }

  nuxtApp.provide('site', siteState.value)
  nuxtApp.provide('siteHost', hostState.value)
  nuxtApp.provide('siteTopic', topicState.value)
})
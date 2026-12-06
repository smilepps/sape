import { defineNuxtPlugin, useState } from '#app'

export default defineNuxtPlugin(async (nuxtApp) => {
  const siteState = useState<any>('site-config', () => null)
  const hostState = useState<string>('site-host', () => '')

  // During hydration the payload from the server is reused. This request
  // only runs for client-side navigations where no SSR payload exists.
  if (!siteState.value) {
    try {
      const data = await $fetch<{ site: any; host: string }>('/api/site.config')
      siteState.value = data.site
      hostState.value = data.host
    } catch {
      // Keep the site empty; the page will render its fallback state.
    }
  }

  nuxtApp.provide('site', siteState.value)
  nuxtApp.provide('siteHost', hostState.value)
})

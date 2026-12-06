import { useFetch, useAsyncData } from '#app'

export interface SiteConfig {
  domain: string
  canonicalUrl: string
  zone?: string
  slug: string
  theme: string
  title: string
  brand: string
  tagline?: string
  description?: string
  seoTitle?: string
  seoDescription?: string
  logo?: string
  heroImage?: string
  heroImageAlt?: string
  heroKicker?: string
  heroTitle?: string
  heroText?: string
  heroButton?: string
  layoutVariant?: string
  designTokens?: Record<string, string>
  groups?: Array<{ id: string; label: string; description?: string; icon?: string }>
  homeBlocks?: string[]
  categories?: Array<{ id: string; label: string; topics?: string[] }>
  navSections?: Array<{ id: string; label: string; description?: string; icon?: string }>
  sape?: { enabled: boolean; user_code: string; site_id: string; max_links_per_block: number }
  advertising?: any
  [key: string]: any
}

/**
 * Returns the site config for the current request host.
 * Works on both server (SSR) and client.
 */
export function useSite() {
  const { data, pending, error, refresh } = useAsyncData(
    'site-config',
    () => useFetch<{ site: SiteConfig; host: string }>('/api/site.config')
  )

  return {
    site: data.value?.site,
    host: data.value?.host,
    pending,
    error,
    refresh,
  }
}

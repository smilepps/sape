import { computed } from 'vue'
import { useCookie, useNuxtApp } from '#app'

export const SUPPORTED_LANGS = [
  { code: 'en', label: 'English' },
  { code: 'ru', label: 'Русский' },
  { code: 'es', label: 'Español' },
  { code: 'de', label: 'Deutsch' },
  { code: 'fr', label: 'Français' },
  { code: 'zh', label: '简体中文' },
  { code: 'ja', label: '日本語' },
  { code: 'uk', label: 'Українська' },
  { code: 'ko', label: '한국어' },
  { code: 'pt', label: 'Português' },
  { code: 'bn', label: 'বাংলা' },
  { code: 'it', label: 'Italiano' },
  { code: 'fa', label: 'فارسی' },
  { code: 'cs', label: 'Čeština' },
  { code: 'zh-hk', label: '繁體中文' },
  { code: 'pl', label: 'Polski' },
]
export const DEFAULT_LANG = 'en'

function isSupported(value: string) {
  return SUPPORTED_LANGS.some((lang) => lang.code === value)
}

export function isRussianOnlyHost(host = '') {
  const hostname = host.split(':')[0].trim().toLowerCase()
  return hostname.endsWith('.ru') || hostname.endsWith('.xn--p1ai')
}

export function isRussianDefaultHost(host = '') {
  const hostname = host.split(':')[0].trim().toLowerCase()
  return isRussianOnlyHost(hostname)
    || hostname === 'bio.localhost'
    || hostname === 'dwsads.localhost'
}

export function defaultLangForHost(host = '') {
  return isRussianDefaultHost(host) ? 'ru' : DEFAULT_LANG
}

/**
 * Extracts a language from a URL prefix (for example /ru/article/...).
 */
export function extractLangFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/([a-z]{2})\//)
  return match && isSupported(match[1]) ? match[1] : null
}

function getLangCookie(cookieHeader?: string): string | null {
  const source = cookieHeader || (typeof document !== 'undefined' ? document.cookie : '')
  if (!source) return null
  const match = source.match(/(?:^|; )lang=([^;]+)/)
  return match ? match[1] : null
}

/**
 * Reactive language state. The server reads the `lang` cookie from the
 * request, the client from document.cookie; both use the same Nuxt cookie
 * ref, so SSR and hydration stay in sync.
 */
export function useLang(cookieHeader?: string) {
  const cookie = useCookie<string | null>('lang', { default: () => null })
  const nuxtApp = useNuxtApp()

  const currentLang = computed(() => {
    const host = String(
      (nuxtApp as any).$siteHost
      || (nuxtApp as any).$site?.domain
      || (typeof window !== 'undefined' ? window.location.hostname : '')
    )
    // Russian-only sites never load another language dictionary, even if a
    // stale lang cookie is present. bio/dwsads are Russian by default but keep
    // their explicitly supported translations.
    if (isRussianOnlyHost(host)) return 'ru'
    if (isRussianDefaultHost(host) && !String(cookie.value || getLangCookie(cookieHeader) || '')) return 'ru'

    const fromPath =
      typeof window !== 'undefined' ? extractLangFromPath(window.location.pathname) : null
    if (fromPath) return fromPath

    const fromCookie = String(cookie.value || getLangCookie(cookieHeader) || '')
    if (isSupported(fromCookie)) return fromCookie

    const siteLang = String((nuxtApp as any).$site?.lang || '')
    if (isSupported(siteLang)) return siteLang
    return defaultLangForHost(host)
  })

  const isCom =
    typeof location !== 'undefined' ? location.hostname.endsWith('.com') : false

  return {
    currentLang,
    isCom,
    supportedLangs: SUPPORTED_LANGS,
    defaultLang: DEFAULT_LANG,
  }
}

export function getLangFromRequest(headers: any): string {
  const host = String(headers?.host || '')
  if (isRussianOnlyHost(host)) return 'ru'
  const lang = getLangCookie(headers?.cookie || '')
  return lang && isSupported(lang) ? lang : defaultLangForHost(host)
}

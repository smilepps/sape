import { computed } from 'vue'
import { useAsyncData, $fetch } from '#app'

interface TranslationOverlay {
  lang: string
  site?: Record<string, any>
  categories?: Array<{ label: string }>
  groups?: Array<{ label: string; description?: string }>
  articles?: Record<string, any>
  common?: Record<string, string>
  [key: string]: any
}

/**
 * Загружает языковой словарь хромы через /api/site.config (БД site_i18n + файл-fallback).
 * Возвращает реактивный `translations`.
 */
export function useI18n(site: any, lang: string) {
  const host = site?.domain || 'bio.com'
  const url = `/api/site.config`

  const { data, pending, error } = useAsyncData(
    `i18n-${lang}-${host}`,
    async () => $fetch(url, { query: { host, lang } }),
    { watch: [() => lang] }
  )

  // site.config возвращает { site, host, lang }; языковой overlay уже смёржен в site.
  const translations = computed<TranslationOverlay>(() => (data.value as any)?.site || {})

  return { translations, pending, error, lang }
}
import { domainToASCII } from 'node:url'
import { dbQuery } from './db'

export interface SiteRegistryEntry {
  /** Нормализованный домен без протокола/порта. Пусто — сайт без домена. */
  domain: string
  /** Тематика = `components/topic/<topic>`. */
  topic: string
  /** Домен или локальный `<topic>.localhost`. */
  host: string
  /** Полный адрес для открытия. */
  url: string
  /** Каталог per-topic файлов. */
  directory: string
  /** Сайт открывается только на localhost. */
  localhost: boolean
}

export interface SiteRegistryRow {
  domain: string | null
  topic: string
}

export function normalizeSiteDomain(value = '') {
  let host = String(value || '').trim()
  if (!host) return ''
  host = host.replace(/^https?:\/\//i, '').split('/')[0].trim().toLowerCase()
  host = host.split(',')[0].trim().replace(/:\d+$/, '').replace(/\.$/, '')
  return domainToASCII(host) || host
}

export function normalizeSiteTopic(value = '') {
  const topic = String(value || '').trim().replace(/^components[\\/]topic[\\/]/i, '').replace(/[\\/]+/g, '-')
  if (!topic) return ''
  return topic
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^[-._]+|[-._]+$/g, '')
}

export function makeSiteRegistryEntry(domain: string | null | undefined, topic: string): SiteRegistryEntry | null {
  const normalizedDomain = normalizeSiteDomain(domain || '')
  const normalizedTopic = normalizeSiteTopic(topic)
  if (!normalizedTopic) return null

  const localhost = !normalizedDomain
  const host = normalizedDomain || `${normalizedTopic}.localhost`
  return {
    domain: normalizedDomain,
    topic: normalizedTopic,
    host,
    url: normalizedDomain ? `https://${normalizedDomain}` : `http://${host}`,
    directory: `components/topic/${normalizedTopic}`,
    localhost,
  }
}

/** Кэш реестра в памяти процесса: таблица мала и меняется редко, гасим лишний DB-round-trip на каждый запрос. */
const REGISTRY_CACHE_MS = 60_000
let registryCache: { at: number; entries: SiteRegistryEntry[] } | null = null

/** Единственный реестр сайтов: PostgreSQL `site_registry(domain, topic)`. */
export async function loadSiteRegistry(): Promise<SiteRegistryEntry[]> {
  const now = Date.now()
  if (registryCache && now - registryCache.at < REGISTRY_CACHE_MS) {
    return registryCache.entries
  }
  const rows = await dbQuery<SiteRegistryRow[]>(
    `SELECT domain, topic FROM site_registry ORDER BY id`,
  )
  const entries = rows
    .map((row) => makeSiteRegistryEntry(row.domain, row.topic))
    .filter((entry): entry is SiteRegistryEntry => Boolean(entry))
  registryCache = { at: now, entries }
  return entries
}

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

const ROOT = path.resolve(__dirname, '..');
const CACHE_DIR = path.join(ROOT, 'data', 'sape-links');
const CACHE_TTL_MS = Number(process.env.SAPE_CACHE_TTL_MS || 3600 * 1000);
const DEFAULT_MAX_PER_BLOCK = 2;
const DISPENSER_HOST = 'dispenser.globalbacklinks.com';
const USER_AGENT = 'BACKLINKS_Client Node/1.5.6';

function ensureCacheDir() {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
}

function cacheFile(host) {
  return path.join(CACHE_DIR, `${host}.links.db`);
}

function readCache(host) {
  try {
    return JSON.parse(fs.readFileSync(cacheFile(host), 'utf8'));
  } catch {
    return null;
  }
}

function writeCache(host, data) {
  ensureCacheDir();
  fs.writeFileSync(cacheFile(host), JSON.stringify(data, null, 2), 'utf8');
}

function cachedLinks(host) {
  const data = readCache(host);
  if (!data || !Array.isArray(data.links)) return [];
  return data.links;
}

function cacheFresh(host) {
  const data = readCache(host);
  if (!data) return false;
  return Date.now() - Number(data.fetchedAt || 0) < CACHE_TTL_MS;
}

function httpGet(host, path, timeoutMs) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: host,
      port: 80,
      path,
      method: 'GET',
      timeout: timeoutMs || 15000,
      headers: {
        'User-Agent': USER_AGENT,
        'Accept-Charset': 'UTF-8',
        'Host': DISPENSER_HOST,
      },
    }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode || 0, body: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
    req.end();
  });
}

// ---------- PHP unserialize ----------
function phpUnserialize(data, offset) {
  if (offset === undefined) offset = 0;
  const ch = data[offset];

  if (ch === 'N') {
    return { value: null, offset: offset + 2 };
  }
  if (ch === 'b') {
    const m = /^b:([01]);/.exec(data.slice(offset));
    if (!m) throw new Error('Invalid boolean');
    return { value: m[1] === '1', offset: offset + m[0].length };
  }
  if (ch === 'i') {
    const m = /^i:(-?\d+);/.exec(data.slice(offset));
    if (!m) throw new Error('Invalid integer');
    return { value: parseInt(m[1], 10), offset: offset + m[0].length };
  }
  if (ch === 'd') {
    const m = /^d:([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?);/.exec(data.slice(offset));
    if (!m) throw new Error('Invalid float');
    return { value: parseFloat(m[1]), offset: offset + m[0].length };
  }
  if (ch === 's') {
    const m = /^s:(\d+):"(.*)";/s.exec(data.slice(offset));
    if (!m) throw new Error('Invalid string');
    const len = parseInt(m[1], 10);
    const str = m[2];
    return { value: str.slice(0, len), offset: offset + m[0].length };
  }
  if (ch === 'a') {
    const m = /^a:(\d+):\{/.exec(data.slice(offset));
    if (!m) throw new Error('Invalid array');
    const count = parseInt(m[1], 10);
    let pos = offset + m[0].length;
    const result = {};
    for (let i = 0; i < count; i++) {
      const key = phpUnserialize(data, pos);
      pos = key.offset;
      const val = phpUnserialize(data, pos);
      pos = val.offset;
      result[key.value] = val.value;
    }
    const end = data.indexOf('}', pos);
    if (end < 0) throw new Error('Unterminated array');
    return { value: result, offset: end + 1 };
  }
  throw new Error(`Unknown type at offset ${offset}: ${ch}`);
}

function parseSapeSerialized(data) {
  const result = phpUnserialize(data, 0);
  return result.value;
}

// ---------- Sape client ----------
function buildDispenserUrl(userCode, host) {
  return `http://${DISPENSER_HOST}/code.php?user=${encodeURIComponent(userCode)}&host=${encodeURIComponent(host)}&charset=UTF-8`;
}

function extractLinks(data, requestUri) {
  if (!data || typeof data !== 'object') return [];
  const delimiter = data.__backlinks_delimiter__ || '\n';
  if (data[requestUri] && Array.isArray(data[requestUri])) {
    return data[requestUri];
  }
  // Fallback: if no per-URI key, look for any array of strings
  for (const key of Object.keys(data)) {
    if (key.startsWith('__')) continue;
    if (Array.isArray(data[key])) return data[key];
  }
  return [];
}

async function fetchLinks(userCode, host, timeoutMs) {
  const url = buildDispenserUrl(userCode, host);
  const pathname = new URL(url).pathname + '?' + new URL(url).search;
  try {
    const { status, body } = await httpGet(DISPENSER_HOST, pathname, timeoutMs);
    if (status === 200 && body) {
      if (body.startsWith('FATAL ERROR:')) {
        return { links: [], error: body };
      }
      const parsed = parseSapeSerialized(body);
      if (parsed && typeof parsed === 'object') {
        const links = extractLinks(parsed, '/');
        return { links, data: parsed };
      }
    }
  } catch { /* keep stale cache */ }
  return { links: [], error: 'fetch failed' };
}

function escapeAttr(value) {
  return String(value || '').replace(/"/g, '&quot;');
}

function escapeText(value) {
  return String(value || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function linksHtml(links, count, opts) {
  if (!links || !links.length || !count) return '';
  const slice = links.slice(0, Math.max(0, count));
  const label = opts && opts.label ? escapeText(opts.label) : 'Ссылки';
  const rel = opts && opts.sponsored === false ? '' : ' rel="nofollow sponsored"';
  const target = opts && opts.blank === false ? '' : ' target="_blank"';
  const items = slice.map((link) => {
    if (typeof link === 'string') {
      return `<li class="sape-link"><a href="${escapeAttr(link)}"${rel}${target}>${escapeText(link)}</a></li>`;
    }
    const url = escapeAttr(link.url || link.href || link);
    const titleAttr = link.title || link.anchor || '';
    const text = escapeText(link.text || link.anchor || link.title || link);
    return `<li class="sape-link"><a href="${url}"${rel}${target}${titleAttr ? ` title="${escapeAttr(titleAttr)}"` : ''}>${text}</a></li>`;
  }).join('');
  return `<div class="sape-block" aria-label="${label}"><ul>${items}</ul></div>`;
}

function getLinksHtml(site, count, opts) {
  const sape = site.sape || {};
  if (!sape.enabled || !sape.user_code) return '';
  const effectiveCount = count != null ? count : (sape.max_links_per_block || DEFAULT_MAX_PER_BLOCK);
  const links = cachedLinks(site.host);
  return linksHtml(links, effectiveCount, opts);
}

async function refreshLinks(site, timeoutMs) {
  const sape = site.sape || {};
  if (!sape.enabled || !sape.user_code) return cachedLinks(site.host);
  if (cacheFresh(site.host)) return cachedLinks(site.host);
  const result = await fetchLinks(sape.user_code, site.host, timeoutMs);
  if (result.links && result.links.length) {
    writeCache(site.host, { fetchedAt: Date.now(), links: result.links, data: result.data });
    return result.links;
  }
  return cachedLinks(site.host);
}

function isConfigured(site) {
  const sape = site.sape || {};
  return Boolean(sape.enabled && sape.user_code);
}

module.exports = { getLinksHtml, refreshLinks, isConfigured, cachedLinks, linksHtml, CACHE_DIR, fetchLinks, parseSapeSerialized };

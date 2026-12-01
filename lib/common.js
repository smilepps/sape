'use strict';

// Общие утилиты для app.js (сайты).
// Правила проекта: никаких выдуманных фактов, все внешние вызовы с таймаутом
// и кэшем, все файлы читаются только внутри каталога проекта.

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const https = require('node:https');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');

let envLoaded = false;
// Минимальный загрузчик .env: не перезаписывает переменные, заданные в системе или docker.
function loadEnv(file = path.join(ROOT, '.env')) {
  if (envLoaded) return process.env;
  envLoaded = true;
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch { return process.env; }
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
  return process.env;
}

function insideRoot(target) {
  const resolved = path.resolve(target);
  return resolved === ROOT || resolved.startsWith(`${ROOT}${path.sep}`);
}

function readJson(file, fallback) {
  if (!insideRoot(file)) throw new Error(`Path outside project: ${file}`);
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (error) {
    if (error.code === 'ENOENT') return fallback;
    throw new Error(`Broken JSON in ${path.relative(ROOT, file)}: ${error.message}`);
  }
}

function writeJson(file, value) {
  if (!insideRoot(file)) throw new Error(`Path outside project: ${file}`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temp, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  if (process.platform !== 'win32') { try { fs.chmodSync(temp, 0o600); } catch { /* на Windows не нужно */ } }
  fs.renameSync(temp, file);
  return file;
}

function dataPath(...parts) { return path.join(DATA_DIR, ...parts); }
function readDataJson(relative, fallback) { return readJson(dataPath(relative), fallback); }
function writeDataJson(relative, value) { return writeJson(dataPath(relative), value); }

// ---------- Контентные данные (страницы, FAQ, семантика, коммерческие ссылки) ----------

function loadPagesConfig() {
  return readDataJson(path.join('pages.json'), { note: 'Файл создан автоматически, заполните тексты страниц.', sites: {} });
}

function loadFaqConfig() {
  return readDataJson(path.join('faq.json'), { note: 'Файл создан автоматически, заполните вопросы и ответы.', sites: {} });
}

function loadKeywordPool(slug) {
  if (!slug || !/^[a-z0-9-]+$/.test(slug)) return { keywords: [] };
  return readDataJson(path.join('keywords', `${slug}.json`), { keywords: [] });
}

function loadCommercialLinks() {
  return readDataJson(path.join('commercial-links.json'), { links: [] });
}

function loadSeoPlan() {
  return readDataJson(path.join('seo-plan.json'), { tasks: [] });
}

function saveSeoPlan(plan) { return writeDataJson(path.join('seo-plan.json'), plan); }

const AD_NETWORKS = [
  { id: 'adsense', name: 'Google AdSense', scriptHosts: ['pagead2.googlesyndication.com'], tcfVendor: '755', requires: ['publisherId', 'slotId'] },
  { id: 'admanager', name: 'Google Ad Manager (GPT)', scriptHosts: ['securepubads.g.doubleclick.net'], tcfVendor: '755', requires: ['networkCode', 'slotPath'] },
  { id: 'rsya', name: 'РСЯ (Яндекс Директ, рекламная сеть)', scriptHosts: ['yandex.ru', 'an.yandex.ru'], tcfVendor: '213', requires: ['siteId', 'blockId'] },
  { id: 'direct', name: 'Прямые рекламодатели и партнёрские материалы', scriptHosts: [], tcfVendor: '', requires: ['advertiser', 'destination'] },
  { id: 'vk', name: 'VK Реклама (бывш. MyTarget)', scriptHosts: ['ad.mail.ru', 'top-fwz1.mail.ru'], tcfVendor: '', requires: ['pixelId', 'slotId'] },
  { id: 'native', name: 'Нативные площадки и биржи статей (Sape, Miralinks, «Предложи»)', scriptHosts: [], tcfVendor: '', requires: ['advertiser', 'destination'] },
];
const NETWORK_IDS = new Set(AD_NETWORKS.map((network) => network.id));

const ADMONITO_ADS = new Set([
  'google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0',
  'yandex.ru, render-media-0000000, DIRECT',
]);

// ads.txt: только валидные строки по стандарту IAB, плейсхолдеры admopi не публикуем.
function adsTxtLines(site) {
  const entries = Array.isArray(site.advertising?.adsTxtEntries) ? site.advertising.adsTxtEntries : [];
  const lines = [];
  for (const raw of entries) {
    const line = String(raw || '').trim();
    if (!line || line.startsWith('#')) continue;
    if (ADMONITO_ADS.has(line.toLowerCase())) continue;
    if (!/^[A-Za-z0-9.-]+,\s*[A-Za-z0-9_-]+,\s*(?:DIRECT|RESELLER)(?:,\s*[A-Za-z0-9_.-]+)?$/i.test(line)) continue;
    lines.push(line);
  }
  return lines;
}

// ---------- Dates ----------

function isoDate(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.valueOf()) ? '' : date.toISOString().slice(0, 10);
}

function daysAgo(value) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? null : Math.floor((Date.now() - date.valueOf()) / 86400000);
}

// ---------- Sape API ----------

function httpRequest(urlString, { method = 'GET', headers = {}, body = '', timeoutMs = 12000 } = {}) {
  return new Promise((resolve, reject) => {
    let url;
    try { url = new URL(urlString); } catch { return reject(new Error('Invalid Sape endpoint URL.')); }
    if (!['https:', 'http:'].includes(url.protocol)) return reject(new Error('Sape endpoint must be http(s).'));
    const lib = url.protocol === 'https:' ? https : http;
    const request = lib.request(url, { method, headers: { 'User-Agent': 'sape-editorial-site/1.0', ...headers }, timeout: timeoutMs }, (response) => {
      const chunks = [];
      let size = 0;
      response.on('data', (chunk) => {
        size += chunk.length;
        if (size > 2_000_000) { request.destroy(new Error('Sape response too large.')); return; }
        chunks.push(chunk);
      });
      response.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        let json = null;
        try { json = JSON.parse(text); } catch { /* Sape отвечает и обычным текстом */ }
        resolve({ status: response.statusCode || 0, text: text.slice(0, 20000), json, headers: response.headers });
      });
    });
    request.on('timeout', () => request.destroy(new Error('Sape request timed out.')));
    request.on('error', reject);
    if (body) request.write(body);
    request.end();
  });
}

function formEncode(values) {
  return Object.entries(values).map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value ?? ''))}`).join('&');
}

// Кэш статуса Sape: панель и сервис не должны дублировать запросы каждые 5 секунд.
let sapeCache = { at: 0, value: null };

function firstString(...values) {
  for (const value of values) if (typeof value === 'string' && value.trim()) return value.trim();
  return '';
}

function extractTicket(payload, text) {
  if (payload && typeof payload === 'object') {
    const direct = firstString(payload.AUTH_TICKET, payload.authTicket, payload.ticket, payload.token);
    if (direct) return direct;
  }
  const match = /AUTH_TICKET["'\s:=]+([A-Za-z0-9_-]{8,200})/i.exec(text || '');
  return match ? match[1] : '';
}

function extractJwt(payload, text) {
  if (payload && typeof payload === 'object') {
    const direct = firstString(payload.JWT, payload.jwt, payload.access_token, payload.accessToken, payload.token);
    if (direct) return direct;
  }
  const match = /(?:JWT|jwt|token)["'\s:=]+([A-Za-z0-9._-]{20,800})/.exec(text || '');
  return match ? match[1] : '';
}

// Проверка аккаунта Sape: логин -> AUTH_TICKET -> JWT -> данные пользователя.
// Ничего не выдумываем: если полей нет, честно сообщаем про неизвестный формат ответа.
async function sapeStatus(sapeConfig, { force = false, ttlMs = 60000 } = {}) {
  const sape = sapeConfig || {};
  const login = String(process.env[sape.loginEnv || 'SAPE_LOGIN'] || '').trim();
  const apiToken = String(process.env[sape.apiTokenEnv || 'SAPE_API_TOKEN'] || '').trim();
  const base = String(sape.apiBaseUrl || 'https://api-links.sape.ru').replace(/\/+$/, '');
  const timeoutMs = Number(sape.requestTimeoutMs || 12000);
  const checkedAt = new Date().toISOString();

  if (!login || !apiToken) {
    return { configured: false, reachable: false, checkedAt, steps: [], user: null, message: 'Укажите SAPE_LOGIN и SAPE_API_TOKEN в .env, чтобы проверить аккаунт и стоимость арендных ссылок.' };
  }
  if (!force && sapeCache.value && Date.now() - sapeCache.at < ttlMs) return sapeCache.value;

  const steps = [];
  let user = null;
  let fatal = '';
  try {
    let jwt = String(process.env[sape.jwtEnv || 'SAPE_JWT'] || '').trim();
    let cookieHeader = '';
    if (!jwt) {
      let ticket = String(process.env[sape.authTicketEnv || 'SAPE_AUTH_TICKET'] || '').trim();
      if (!ticket) {
        const loginResponse = await httpRequest(`${base}${sape.loginPath || '/login'}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(formEncode({ login, apiToken })) },
          body: formEncode({ login, apiToken }),
          timeoutMs: Number(sape.connectTimeoutMs || 8000) + timeoutMs,
        });
        ticket = extractTicket(loginResponse.json, loginResponse.text);
        const setCookie = Array.isArray(loginResponse.headers?.['set-cookie']) ? loginResponse.headers['set-cookie'] : (loginResponse.headers?.['set-cookie'] ? [loginResponse.headers['set-cookie']] : []);
        cookieHeader = setCookie.map((c) => String(c).split(';')[0]).filter(Boolean).join('; ');
        steps.push({ step: 'login', status: loginResponse.status, ok: Boolean(ticket) });
        if (!ticket) fatal = 'Sape не вернул AUTH_TICKET. Проверьте логин, API-токен и доступность аккаунта.';
      } else {
        steps.push({ step: 'login', status: 0, ok: true, note: 'использован SAPE_AUTH_TICKET из .env' });
      }
      if (ticket && !fatal) {
        const authResponse = await httpRequest(`${base}${sape.authPath || '/auth'}?${formEncode({ ticket })}`, { timeoutMs, headers: cookieHeader ? { Cookie: cookieHeader } : {} });
        jwt = extractJwt(authResponse.json, authResponse.text);
        steps.push({ step: 'auth', status: authResponse.status, ok: Boolean(jwt) });
        if (!jwt) fatal = 'Sape не вернул JWT. Проверьте, что у аккаунта включён доступ к API ссылок.';
      }
    } else {
      steps.push({ step: 'auth', status: 0, ok: true, note: 'использован SAPE_JWT из .env' });
    }
    if (jwt && !fatal) {
      const infoResponse = await httpRequest(`${base}${sape.userInfoPath || '/rest/User/info'}`, { headers: { Authorization: `Bearer ${jwt}`, ...(cookieHeader ? { Cookie: cookieHeader } : {}) }, timeoutMs });
      const payload = infoResponse.json || {};
      user = payload.User || payload.user || (payload.Result && (payload.Result.User || payload.Result)) || payload;
      steps.push({ step: 'userInfo', status: infoResponse.status, ok: infoResponse.status === 200 && Boolean(user && typeof user === 'object' && Object.keys(user).length) });
      if (steps.at(-1).ok !== true) fatal = `Sape вернул статус ${infoResponse.status} для /rest/User/info.`;
    }
  } catch (error) {
    fatal = error.name === 'AbortError' ? 'Таймаут запроса к Sape.' : `Сеть недоступна: ${String(error.message).slice(0, 200)}`;
  }

  const value = {
    configured: true,
    reachable: !fatal && steps.some((entry) => entry.ok),
    checkedAt,
    steps,
    user: user && typeof user === 'object' ? user : null,
    message: fatal || 'Аккаунт Sape подтверждён: сервис может отвечать кабинету на /_sape/status.',
  };
  sapeCache = { at: Date.now(), value };
  return value;
}

module.exports = {
  ROOT, DATA_DIR, loadEnv, insideRoot, readJson, writeJson, dataPath, readDataJson, writeDataJson,
  loadPagesConfig, loadFaqConfig, loadKeywordPool, loadCommercialLinks, loadSeoPlan, saveSeoPlan,
  AD_NETWORKS, NETWORK_IDS, adsTxtLines, isoDate, daysAgo, httpRequest, formEncode, sapeStatus,
};

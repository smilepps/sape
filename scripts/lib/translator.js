'use strict';

// Translation helper for generated site content.
// Uses the public Google Translate endpoint, caches every translated string
// in data/translation-cache.json and never translates {placeholders}.

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = path.resolve(__dirname, '..', '..');
const CACHE_FILE = path.join(ROOT, 'data', 'translation-cache.json');
const ENDPOINT = 'https://translate.googleapis.com/translate_a/single?client=gtx&dt=t';
const SEP = '\n[§§§]\n';
const MAX_CHUNK = 4200;
const MAX_ACTIVE = 3;

let cache = null;
let dirty = false;
let requestsSinceSave = 0;
let active = 0;
const waiters = [];

function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

function cacheKey(lang, text) {
  return `${lang}:${crypto.createHash('sha1').update(text).digest('hex')}`;
}

function loadCache() {
  if (cache) return cache;
  try {
    cache = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
    if (!cache || typeof cache !== 'object') cache = {};
  } catch {
    cache = {};
  }
  return cache;
}

function saveCache(force = false) {
  if (!dirty) return;
  if (!force && requestsSinceSave < 20) return;
  fs.mkdirSync(path.dirname(CACHE_FILE), { recursive: true });
  fs.writeFileSync(CACHE_FILE, `${JSON.stringify(loadCache())}\n`, 'utf8');
  dirty = false;
  requestsSinceSave = 0;
}

async function acquire() {
  if (active >= MAX_ACTIVE) await new Promise((resolve) => waiters.push(resolve));
  active += 1;
}

function release() {
  active = Math.max(0, active - 1);
  const next = waiters.shift();
  if (next) next();
}

function decodeEntities(text) {
  return String(text || '')
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

async function requestTranslate(text, lang, source) {
  let lastError = null;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    await acquire();
    try {
      if (attempt > 0) await sleep(1200 * attempt);
      await sleep(80);
      const response = await fetch(`${ENDPOINT}&sl=${encodeURIComponent(source)}&tl=${encodeURIComponent(lang)}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36',
        },
        body: `q=${encodeURIComponent(text)}`,
        signal: AbortSignal.timeout(45000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      const parts = Array.isArray(payload && payload[0]) ? payload[0] : [];
      const result = parts.map((part) => (Array.isArray(part) ? part[0] : '') || '').join('');
      if (!result.trim() && text.trim()) throw new Error('empty translation');
      return decodeEntities(result).trim();
    } catch (error) {
      lastError = error;
      if (attempt < 5) await sleep(300 + attempt * 500);
    } finally {
      release();
    }
  }
  throw new Error(`Translation failed (${lang}): ${lastError && lastError.message ? lastError.message : 'unknown error'}`);
}

async function translateTexts(texts, lang, { source = 'auto', chunkSize = MAX_CHUNK } = {}) {
  const data = loadCache();
  const unique = [...new Set(texts.map((text) => String(text == null ? '' : text)).filter((text) => text.trim()))];
  const missing = unique.filter((text) => !data[cacheKey(lang, text)]);
  const chunks = [];
  let current = [];
  let size = 0;
  for (const text of missing) {
    const cost = text.length + SEP.length;
    if (current.length && size + cost > chunkSize) {
      chunks.push(current);
      current = [];
      size = 0;
    }
    current.push(text);
    size += cost;
  }
  if (current.length) chunks.push(current);

  for (const chunk of chunks) {
    let translatedParts = null;
    try {
      const joined = chunk.join(SEP);
      const translated = await requestTranslate(joined, lang, source);
      const parts = translated.split(/\s*\[§§§\]\s*/);
      if (parts.length === chunk.length) translatedParts = parts.map((part) => part.trim());
    } catch (error) {
      console.warn(`  ! batch failed: ${error.message}`);
    }
    if (!translatedParts) {
      translatedParts = [];
      for (const text of chunk) {
        try {
          translatedParts.push(await requestTranslate(text, lang, source));
        } catch (error) {
          console.warn(`  ! string failed: ${error.message}`);
          translatedParts.push('');
        }
      }
    }
    chunk.forEach((text, index) => {
      const translated = translatedParts[index];
      if (translated && translated.trim()) data[cacheKey(lang, text)] = translated.trim();
    });
    dirty = true;
    requestsSinceSave += 1;
    saveCache();
  }

  return texts.map((text) => {
    const value = String(text == null ? '' : text);
    if (!value.trim()) return value;
    return data[cacheKey(lang, value)] || value;
  });
}

async function translateTemplates(templates, lang, options = {}) {
  // Replace {placeholders} with tokens that Google preserves and keeps in place.
  const names = [];
  for (const template of templates) {
    for (const match of String(template).matchAll(/\{(\w+)\}/g)) {
      if (!names.includes(match[1])) names.push(match[1]);
    }
  }
  const token = (name) => `__${names.indexOf(name) + 1}__`;
  const tokenized = templates.map((template) => String(template).replace(/\{(\w+)\}/g, (_, name) => token(name)));
  const translated = await translateTexts(tokenized, lang, options);
  return translated.map((text) => String(text).replace(/__\s*(\d+)\s*__/g, (match, index) => {
    const name = names[Number(index) - 1];
    return name ? `{${name}}` : match;
  }));
}

function flush() { saveCache(true); }

module.exports = { translateTexts, translateTemplates, flush, CACHE_FILE };

'use strict';

// Translation helper for generated site content.
// Uses the public Google Translate Chrome-extension endpoint, caches every
// translated string in data/translation-cache.json and never translates
// {placeholders}. Unlike the single-text gtx endpoint, this one accepts many
// independent `q` fields, so batches need no separator and cannot drift.

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = path.resolve(__dirname, '..', '..');
const CACHE_FILE = path.join(ROOT, 'data', 'translation-cache.json');
const ENDPOINT = 'https://clients5.google.com/translate_a/t?client=dict-chrome-ex';
const MAX_CHUNK = 3500;
const MAX_ITEMS = 50;
const MAX_ACTIVE = 2;
const MIN_DELAY = 120;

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
  if (!force && requestsSinceSave < 10) return;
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

function unwrap(value) {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    if (typeof value[0] === 'string') return value[0];
    return unwrap(value[0]);
  }
  return '';
}

async function requestBatch(batch, lang, source) {
  let lastError = null;
  for (let attempt = 0; attempt < 7; attempt += 1) {
    await acquire();
    try {
      await sleep(MIN_DELAY);
      const body = batch.map((text) => `q=${encodeURIComponent(text)}`).join('&');
      const response = await fetch(`${ENDPOINT}&sl=${encodeURIComponent(source)}&tl=${encodeURIComponent(lang)}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36',
        },
        body,
        signal: AbortSignal.timeout(45000),
      });
      if (!response.ok) {
        const error = new Error(`HTTP ${response.status}`);
        error.status = response.status;
        throw error;
      }
      const payload = await response.json();
      if (!Array.isArray(payload) || payload.length !== batch.length) {
        throw new Error(`unexpected payload shape (${Array.isArray(payload) ? payload.length : typeof payload} for ${batch.length})`);
      }
      const translated = payload.map((item) => decodeEntities(unwrap(item)).trim());
      if (batch.some((text, index) => text.trim() && !translated[index])) {
        throw new Error('empty translation');
      }
      return translated;
    } catch (error) {
      lastError = error;
      const status = Number(error.status) || 0;
      if (status === 429) await sleep(8000 + attempt * 4000);
      else if (attempt < 6) await sleep(600 + attempt * 800);
    } finally {
      release();
    }
  }
  throw new Error(`Translation failed (${lang}): ${lastError && lastError.message ? lastError.message : 'unknown error'}`);
}

async function translateBatch(batch, lang, source) {
  try {
    return await requestBatch(batch, lang, source);
  } catch (error) {
    if (batch.length <= 1) {
      console.warn(`  ! string failed: ${error.message}`);
      return [''];
    }
    console.warn(`  ! batch of ${batch.length} failed, splitting: ${error.message}`);
    const middle = Math.ceil(batch.length / 2);
    const left = await translateBatch(batch.slice(0, middle), lang, source);
    const right = await translateBatch(batch.slice(middle), lang, source);
    return left.concat(right);
  }
}

async function translateTexts(texts, lang, { source = 'auto', chunkSize = MAX_CHUNK } = {}) {
  const data = loadCache();
  const unique = [...new Set(texts.map((text) => String(text == null ? '' : text)).filter((text) => text.trim()))];
  const missing = unique.filter((text) => !data[cacheKey(lang, text)]);
  const chunks = [];
  let current = [];
  let size = 0;
  for (const text of missing) {
    const cost = text.length + 8;
    if (current.length && (size + cost > chunkSize || current.length >= MAX_ITEMS)) {
      chunks.push(current);
      current = [];
      size = 0;
    }
    current.push(text);
    size += cost;
  }
  if (current.length) chunks.push(current);

  for (const chunk of chunks) {
    const translated = await translateBatch(chunk, lang, source);
    chunk.forEach((text, index) => {
      const value = translated[index];
      if (value && value.trim()) data[cacheKey(lang, text)] = value.trim();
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

#!/usr/bin/env node
/**
 * validate-content.js — проверки контента перед публикацией.
 * Запуск из корня: node scripts/validate-content.js
 * Проверяет: валидность JSON, синтаксис JS, существование картинок из манифестов,
 * уникальность slug, минимальные размеры статей (предупреждения).
 * Выход: код 0 — замечаний нет, 1 — есть ошибки, 2 — предупреждений достаточно строгих нет.
 */
'use strict';

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');
const errors = [];
const warnings = [];

function walk(dir, filter, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, filter, out);
    else if (filter(full)) out.push(full);
  }
  return out;
}

// 1. Синтаксис JS
for (const file of walk(root, (f) => f.endsWith('.js') && !f.includes(`${path.sep}scripts${path.sep}`))) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) errors.push(`JS: ${path.relative(root, file)} — ${result.stderr.trim().split('\n')[0]}`);
}

// 2. Валидность JSON (кроме ответов генератора и чек-листов в scripts)
for (const file of walk(root, (f) => f.endsWith('.json') && !f.includes(`${path.sep}generated${path.sep}`))) {
  try {
    JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    errors.push(`JSON: ${path.relative(root, file)} — ${error.message}`);
  }
}

// 3. Манифесты сайтов: картинки, slug, размеры статей
const words = (article) =>
  (article.sections || []).reduce((sum, s) => {
    const text = [...(s.paragraphs || []), ...(s.list || []), s.note || ''].join(' ');
    return sum + text.split(/\s+/).filter(Boolean).length;
  }, 0);

function assetExists(src, siteDir) {
  const relative = src.slice(1);
  return fs.existsSync(path.join(siteDir, relative)) || fs.existsSync(path.join(root, 'public', relative));
}

const config = JSON.parse(fs.readFileSync(path.join(root, 'config.json'), 'utf8'));
const canonicalSitesDir = path.join(root, 'content', 'sites');
const siteEntries = fs.existsSync(canonicalSitesDir)
  ? fs.readdirSync(canonicalSitesDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => ({ directory: path.join('content', 'sites', entry.name) }))
  : (config.sites || []);
for (const siteEntry of siteEntries) {
  const dir = path.resolve(root, siteEntry.directory);
  const manifestFile = path.join(dir, 'site.json');
  if (!fs.existsSync(manifestFile)) {
    errors.push(`сайт ${siteEntry.directory}: нет site.json`);
    continue;
  }
  const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  const minimumWords = (manifest.contentSettings || {}).minimumWords || 550;
  const minimumSections = (manifest.contentSettings || {}).minimumSections || 7;

  for (const field of ['logo', 'favicon', 'heroImage']) {
    if (typeof manifest[field] === 'string' && manifest[field].startsWith('/assets/')) {
      if (!assetExists(manifest[field], dir)) {
        errors.push(`${manifest.slug}: ${field} → ${manifest[field]} не найден`);
      }
    }
  }

  const articles = [...(manifest.articles || [])];
  const articlesDir = path.join(dir, 'articles');
  if (fs.existsSync(articlesDir)) {
    for (const file of fs.readdirSync(articlesDir).filter((f) => f.endsWith('.json'))) {
      try {
        articles.push(JSON.parse(fs.readFileSync(path.join(articlesDir, file), 'utf8')));
      } catch (error) {
        errors.push(`${manifest.slug}: articles/${file} — ${error.message}`);
      }
    }
  }

  const seen = new Set();
  for (const article of articles) {
    const label = `${manifest.slug}/${article.slug || 'без slug'}`;
    if (!article.slug) errors.push(`${label}: пустой slug`);
    else if (seen.has(article.slug)) errors.push(`${label}: дубль slug`);
    else seen.add(article.slug);
    for (const field of ['image']) {
      if (typeof article[field] === 'string' && article[field].startsWith('/assets/') &&
          !assetExists(article[field], dir)) {
        errors.push(`${label}: ${field} → ${article[field]} не найден`);
      }
    }
    const sections = (article.sections || []).length;
    if (sections < minimumSections) warnings.push(`${label}: разделов ${sections} < ${minimumSections}`);
    const count = words(article);
    if (count < minimumWords) warnings.push(`${label}: слов ${count} < ${minimumWords}`);
  }
}

// 4. Уникальность параграфов и смешение языков
const allParas = new Map();
const enRatio = (text) => {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return 0;
  return words.filter((w) => /^[A-Za-z][A-Za-z'-]*$/.test(w)).length / words.length;
};
for (const siteEntry of siteEntries) {
  const dir = path.resolve(root, siteEntry.directory);
  const manifestFile = path.join(dir, 'site.json');
  if (!fs.existsSync(manifestFile)) continue;
  const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  const articlesDir = path.join(dir, 'articles');
  const list = [...(manifest.articles || [])];
  if (fs.existsSync(articlesDir)) {
    for (const file of fs.readdirSync(articlesDir).filter((f) => f.endsWith('.json'))) {
      try { list.push(JSON.parse(fs.readFileSync(path.join(articlesDir, file), 'utf8'))); } catch (e) {}
    }
  }
  for (const article of list) {
    const paras = [];
    for (const s of (article.sections || [])) {
      for (const p of (s.paragraphs || [])) paras.push(p);
      if (s.note) paras.push(s.note);
    }
    const text = paras.join(' ');
    const er = enRatio(text);
    const hasCyr = /[\u0400-\u04FF]/.test(text);
    if (hasCyr && er > 0.15) warnings.push(`${manifest.slug}/${article.slug}: смешение языков (англ. слов ${Math.round(er*100)}%)`);
    for (const p of paras) {
      const key = String(p).trim().toLowerCase().replace(/\s+/g, ' ');
      allParas.set(key, (allParas.get(key) || 0) + 1);
    }
  }
}
const dupParas = [...allParas.entries()].filter(([k, v]) => v > 3);
if (dupParas.length) warnings.push(`Повторяющиеся параграфы (>3 раз): ${dupParas.length}`);

// 5. Запрет CJK в канонических текстах ru/en (base-статьи и dict-записи)
const cjkRe = /[\u3000-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef\uac00-\ud7a3]/;
const cjkFields = ['title', 'seoTitle', 'seoDescription', 'excerpt', 'imageAlt', 'categoryLabel', 'topicLabel'];
function checkCjk(label, obj) {
  for (const field of cjkFields) {
    if (typeof obj[field] === 'string' && cjkRe.test(obj[field])) {
      errors.push(`${label}: CJK в поле ${field}`);
    }
  }
  for (const s of (obj.sections || [])) {
    if (typeof s.heading === 'string' && cjkRe.test(s.heading)) errors.push(`${label}: CJK в heading раздела`);
    if (typeof s.note === 'string' && cjkRe.test(s.note)) errors.push(`${label}: CJK в note раздела`);
  }
  for (const f of (obj.faq || [])) {
    if (typeof f.question === 'string' && cjkRe.test(f.question)) errors.push(`${label}: CJK в вопросе FAQ`);
    if (typeof f.answer === 'string' && cjkRe.test(f.answer)) errors.push(`${label}: CJK в ответе FAQ`);
  }
}
const isRuHost = (h) => h.endsWith('.ru') || h.endsWith('.xn--p1ai');
for (const siteEntry of siteEntries) {
  const dir = path.resolve(root, siteEntry.directory);
  const host = path.basename(dir);
  const canonLang = isRuHost(host) || host === 'bio.localhost' || host === 'dwsads.localhost' ? 'ru' : 'en';
  const articlesDir = path.join(dir, 'articles');
  if (fs.existsSync(articlesDir)) {
    for (const file of fs.readdirSync(articlesDir).filter((f) => f.endsWith('.json'))) {
      try {
        const a = JSON.parse(fs.readFileSync(path.join(articlesDir, file), 'utf8'));
        if (a.slug && (a.lang || canonLang) === canonLang) checkCjk(`${host}/${a.slug}`, a);
      } catch (e) {}
    }
  }
  const dictPath = path.join(dir, 'i18n', `${canonLang}.json`);
  if (fs.existsSync(dictPath)) {
    try {
      const dict = JSON.parse(fs.readFileSync(dictPath, 'utf8'));
      for (const [slug, entry] of Object.entries(dict.articles || {})) {
        checkCjk(`${host}/${canonLang}/${slug}`, entry);
      }
    } catch (e) {}
  }
}

// 6. Проверка ОТОБРАЖАЕМОЙ канонической статьи (base + canonical-dict overlay, mergeArticle-семантика)
for (const siteEntry of siteEntries) {
  const dir = path.resolve(root, siteEntry.directory);
  const host = path.basename(dir);
  const canonLang = isRuHost(host) || host === 'bio.localhost' || host === 'dwsads.localhost' ? 'ru' : 'en';
  const manifestFile = path.join(dir, 'site.json');
  if (!fs.existsSync(manifestFile)) continue;
  const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  const minimumWords = (manifest.contentSettings || {}).minimumWords || 550;
  const minimumSections = (manifest.contentSettings || {}).minimumSections || 7;

  const dictPath = path.join(dir, 'i18n', `${canonLang}.json`);
  let canonDict = {};
  if (fs.existsSync(dictPath)) { try { canonDict = JSON.parse(fs.readFileSync(dictPath, 'utf8')).articles || {}; } catch (e) {} }

  const articlesDir = path.join(dir, 'articles');
  const list = [...(manifest.articles || [])];
  if (fs.existsSync(articlesDir)) {
    for (const file of fs.readdirSync(articlesDir).filter((f) => f.endsWith('.json'))) {
      try { list.push(JSON.parse(fs.readFileSync(path.join(articlesDir, file), 'utf8'))); } catch (e) {}
    }
  }
  for (const article of list) {
    if (!article.slug) continue;
    const tr = canonDict[article.slug] || null;
    // legacy mergeArticle: sections = translation.sections?.length ? translation.sections : base.sections
    const sections = (tr?.sections?.length ? tr.sections : article.sections) || [];
    const normalized = sections.map((s) => ({ ...s, paragraphs: s.paragraphs || s.paragraphы || [] }));
    const count = words({ sections: normalized });
    const label = `${manifest.slug || host}/${article.slug} [отображается]`;
    if (normalized.length < minimumSections) warnings.push(`${label}: разделов ${normalized.length} < ${minimumSections}`);
    if (count < minimumWords) warnings.push(`${label}: слов ${count} < ${minimumWords}`);
  }
}

for (const line of errors) console.error(`ОШИБКА: ${line}`);
for (const line of warnings) console.warn(`ВНИМАНИЕ: ${line}`);
console.log(`Проверка завершена: ошибок ${errors.length}, предупреждений ${warnings.length}.`);
process.exitCode = errors.length ? 1 : 0;

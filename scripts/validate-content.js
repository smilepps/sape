#!/usr/bin/env node
/**
 * validate-content.js — проверки контента перед публикацией.
 * Запуск из корня: node scripts/validate-content.js
 * Проверяет: валидность JSON, синтаксис JS, существование картинок из манифестов,
 * уникальность slug, минимальные размеры статей (предупреждения).
 * Выход: код 0 — замечаний нет, 1 — есть ошибки, 2 — предупреждений достаточно строгих нет.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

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

const config = JSON.parse(fs.readFileSync(path.join(root, 'config.json'), 'utf8'));
for (const siteEntry of config.sites || []) {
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
      if (!fs.existsSync(path.join(dir, manifest[field].slice(1)))) {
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
          !fs.existsSync(path.join(dir, article[field].slice(1)))) {
        errors.push(`${label}: ${field} → ${article[field]} не найден`);
      }
    }
    const sections = (article.sections || []).length;
    if (sections < minimumSections) warnings.push(`${label}: разделов ${sections} < ${minimumSections}`);
    const count = words(article);
    if (count < minimumWords) warnings.push(`${label}: слов ${count} < ${minimumWords}`);
  }
}

for (const line of errors) console.error(`ОШИБКА: ${line}`);
for (const line of warnings) console.warn(`ВНИМАНИЕ: ${line}`);
console.log(`Проверка завершена: ошибок ${errors.length}, предупреждений ${warnings.length}.`);
process.exitCode = errors.length ? 1 : 0;

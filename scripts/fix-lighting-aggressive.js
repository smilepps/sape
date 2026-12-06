#!/usr/bin/env node
/**
 * fix-lighting-aggressive.js — удаляет шаблонные фразы про освещение из всех
 * статей, где они не соответствуют теме сайта.
 * Запуск: node scripts/fix-lighting-aggressive.js
 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const config = JSON.parse(fs.readFileSync(path.join(root, 'config.json'), 'utf8'));

// Фразы, которые указывают на шаблон «освещение/лампы» (без флага g для надёжного test/replace)
const LIGHTING_PATTERNS = [
  'Замеры привычного места чтения, сравнение 2700/3000/4000 K на практике',
  'Замеры привычного места чтения',
  'замеры привычного места чтения',
  'сравнение 2700/3000/4000 K на практике',
  '2700/3000/4000 K',
  'упаковку лампы читать, чтобы не промахнуться',
  'Какую упаковку лампы читать, чтобы не промахнуться',
];

// Сайты, где освещение — уместная тема (не удаляем фразы)
const LIGHTING_SITES = ['home'];

function cleanText(text) {
  if (typeof text !== 'string') return text;
  let result = text;
  for (const pat of LIGHTING_PATTERNS) {
    result = result.split(pat).join('');
  }
  // Убираем множественные пробелы, запятые, точки, оставшиеся после удаления
  result = result.replace(/\s{2,}/g, ' ')
    .replace(/,\s*,/g, ',')
    .replace(/\.\s*\./g, '.')
    .replace(/,\s*\./g, '.')
    .replace(/\(\s*\)/g, '')
    .trim();
  return result;
}

function containsLighting(text) {
  if (typeof text !== 'string') return false;
  return LIGHTING_PATTERNS.some((p) => text.includes(p));
}

let fixed = 0;
let processed = 0;

for (const siteEntry of config.sites || []) {
  const dir = path.resolve(root, siteEntry.directory);
  const manifestFile = path.join(dir, 'site.json');
  if (!fs.existsSync(manifestFile)) continue;

  const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  const articlesDir = path.join(dir, 'articles');
  if (!fs.existsSync(articlesDir)) continue;

  for (const file of fs.readdirSync(articlesDir).filter((f) => f.endsWith('.json') && !f.endsWith('.bak'))) {
    const full = path.join(articlesDir, file);
    let art;
    try {
      art = JSON.parse(fs.readFileSync(full, 'utf8'));
    } catch (e) {
      console.error(`Ошибка JSON: ${full} — ${e.message}`);
      continue;
    }
    processed++;

    const isLightingSite = LIGHTING_SITES.includes(manifest.slug);
    let changed = false;

    // Очищаем простые текстовые поля
    for (const field of ['title', 'seoTitle', 'seoDescription', 'excerpt', 'topicLabel', 'categoryLabel']) {
      if (art[field] && !isLightingSite && containsLighting(art[field])) {
        art[field] = cleanText(art[field]);
        changed = true;
      }
    }

    // Очищаем разделы
    const sections = (art.sections || []).map((s) => {
      let sectionChanged = false;
      const paragraphs = (s.paragraphs || []).map((p) => {
        if (!isLightingSite && containsLighting(p)) {
          const cleaned = cleanText(p);
          if (cleaned.length < 25) {
            sectionChanged = true;
            return '[ТРЕБУЕТСЯ ПЕРЕРАБОТКА: убраны шаблонные фразы про освещение, не относящиеся к теме статьи]';
          }
          sectionChanged = true;
          return cleaned;
        }
        return p;
      });
      const list = (s.list || []).map((item) => {
        if (!isLightingSite && containsLighting(item)) {
          const cleaned = cleanText(item);
          if (cleaned.length < 10) {
            sectionChanged = true;
            return '[ТРЕБУЕТСЯ ПЕРЕРАБОТКА]';
          }
          sectionChanged = true;
          return cleaned;
        }
        return item;
      });
      let note = s.note;
      if (!isLightingSite && note && containsLighting(note)) {
        note = '[ТРЕБУЕТСЯ ПЕРЕРАБОТКА: убраны шаблонные фразы про освещение]';
        sectionChanged = true;
      }
      if (sectionChanged) changed = true;
      return { ...s, paragraphs, list, note };
    });

    // Очищаем ответы FAQ
    const faq = (art.faq || []).map((q) => {
      if (!isLightingSite && q.answer && containsLighting(q.answer)) {
        changed = true;
        return { ...q, answer: cleanText(q.answer) || 'Ответ требует доработки — убраны нерелевантные фразы.' };
      }
      return q;
    });

    if (changed) {
      const bak = full + '.bak';
      if (!fs.existsSync(bak)) fs.copyFileSync(full, bak);
      fs.writeFileSync(full, JSON.stringify({ ...art, sections, faq }, null, 2) + '\n', 'utf8');
      fixed++;
    }
  }
}

console.log(`\n=== ОЧИСТКА ОТ ФРАЗ ПРО ОСВЕЩЕНИЕ ===`);
console.log(`Обработано статей: ${processed}`);
console.log(`Исправлено файлов: ${fixed}`);

process.exitCode = 0;

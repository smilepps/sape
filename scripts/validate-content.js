#!/usr/bin/env node
/**
 * validate-content.js — проверка контента перед публикацией.
 * Проверяет статьи в sites/<site>/articles/*.json на артефакты генерации:
 * английские слова в русском тексте, невидимые символы, дубли пробелов.
 * Запуск из корня: node scripts/validate-content.js
 * Выход: код 0 — замечаний нет, 1 — есть ошибки.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');

const errors = [];

// Английские слова, которые часто попадают в русский текст при генерации
const ENGLISH_ARTIFACTS = [
  /\blower\b/gi,
  /\bdosage\b/gi,
  /\bresponseствен/gi,
  /\bproteger\b/gi,
  /\bstr\w*edn\w*/gi,
];

// Подозрительные невидимые символы
const SUSPICIOUS_PATTERNS = [
  /\s{2,}/,                       // двойной пробел
  /\u00A0/,                       // неразрывный пробел
  /\u200B/,                       // zero-width space
  /\u200C/,                       // zero-width non-joiner
  /\u200D/,                       // zero-width joiner
];

function checkText(text, location) {
  const found = [];

  for (const re of ENGLISH_ARTIFACTS) {
    const match = text.match(re);
    if (match) {
      found.push(`английское слово "${match[0]}"`);
    }
  }

  for (const re of SUSPICIOUS_PATTERNS) {
    if (re.test(text)) {
      found.push(`подозрительный символ: ${re.source}`);
    }
  }

  if (found.length) {
    errors.push(`${location}: ${found.join(', ')}`);
  }
}

function checkArticleFile(filePath) {
  try {
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    // Проверяем только текстовые поля статьи
    const fields = [
      data.title, data.seoTitle, data.seoDescription, data.excerpt,
      data.category, data.categoryLabel, data.topicLabel,
      data.imageAlt,
    ];
    // Разделы и абзацы
    for (const s of data.sections || []) {
      if (s.heading) fields.push(s.heading);
      if (s.note) fields.push(s.note);
      for (const p of s.paragraphs || []) fields.push(p);
      for (const item of s.list || []) fields.push(item);
    }
    // FAQ
    for (const f of data.faq || []) {
      if (f.question) fields.push(f.question);
      if (f.answer) fields.push(f.answer);
    }

    for (const text of fields) {
      if (typeof text === 'string') {
        checkText(text, filePath);
      }
    }
  } catch (e) {
    errors.push(`${filePath}: невалидный JSON: ${e.message}`);
  }
}

function run() {
  console.log('Проверка контента SAPE...');

  const sitesDir = path.join(root, 'sites');
  if (!fs.existsSync(sitesDir)) {
    console.log('Каталог sites/ не найден, проверка пропущена.');
    return;
  }

  for (const site of fs.readdirSync(sitesDir)) {
    const articlesDir = path.join(sitesDir, site, 'articles');
    if (!fs.existsSync(articlesDir)) continue;
    for (const file of fs.readdirSync(articlesDir)) {
      if (!file.endsWith('.json')) continue;
      checkArticleFile(path.join(articlesDir, file));
    }
  }

  if (errors.length) {
    console.log('\nОШИБКИ:');
    errors.forEach((e) => console.log(`  ✗ ${e}`));
    console.log(`\nВсего ошибок: ${errors.length}`);
    process.exitCode = 1;
  } else {
    console.log('Проверка завершена: ошибок нет.');
  }
}

run();

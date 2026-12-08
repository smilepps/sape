#!/usr/bin/env node
/**
 * check-articles-db.js — проверка статей в PostgreSQL на артефакты генерации.
 * Проверяет все статьи всех сайтов на английские слова в русском тексте и
 * невидимые символы.
 * Запуск: node scripts/check-articles-db.js
 * Требует DATABASE_URL в .env или окружении.
 */

import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://sape:sape_pg_dev_2026@127.0.0.1:5433/sape',
});

const ENGLISH_ARTIFACTS = [
  /\blower\b/gi,
  /\bdosage\b/gi,
  /\bresponseствен/gi,
  /\bproteger\b/gi,
  /\bstr\w*edn\w*/gi,
];

const SUSPICIOUS_PATTERNS = [
  /\s{2,}/,
  /\u00A0/,
  /\u200B/,
  /\u200C/,
  /\u200D/,
];

function checkText(text, location) {
  const found = [];
  for (const re of ENGLISH_ARTIFACTS) {
    const match = text.match(re);
    if (match) found.push(`английское слово "${match[0]}"`);
  }
  for (const re of SUSPICIOUS_PATTERNS) {
    if (re.test(text)) found.push(`подозрительный символ: ${re.source}`);
  }
  if (found.length) return found.join(', ');
  return null;
}

async function run() {
  console.log('Проверка статей в PostgreSQL на артефакты...');

  const result = await pool.query(`
    SELECT p.slug,
           tr.title, tr.seo_title, tr.seo_description, tr.excerpt,
           tr.image_alt, tr.category, tr.category_label, tr.topic_label,
           s.heading, s.note,
           pa.text as paragraph_text
    FROM article_publications p
    JOIN articles a ON a.id = p.article_id
    LEFT JOIN article_translations tr ON tr.article_id = a.id
    LEFT JOIN article_sections s ON s.article_id = a.id
    LEFT JOIN article_paragraphs pa ON pa.section_id = s.id
  `);
  const rows = result.rows;

  let errors = 0;
  const seen = new Set();

  for (const r of rows) {
    const fields = [
      r.title, r.seo_title, r.seo_description, r.excerpt,
      r.image_alt, r.category, r.category_label, r.topic_label,
      r.heading, r.note, r.paragraph_text,
    ];

    for (const text of fields) {
      if (typeof text !== 'string') continue;
      const issue = checkText(text, `${r.slug}`);
      if (issue) {
        const key = `${r.slug}:${issue}`;
        if (!seen.has(key)) {
          seen.add(key);
          console.log(`  ✗ ${r.slug}: ${issue}`);
          errors++;
        }
      }
    }
  }

  console.log(`\nВсего ошибок: ${errors}`);
  if (errors > 0) process.exitCode = 1;
  else console.log('Проверка завершена: ошибок нет.');

  await pool.end();
}

run().catch((e) => {
  console.error('Ошибка подключения к БД:', e.message);
  process.exitCode = 1;
});

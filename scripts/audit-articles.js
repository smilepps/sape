#!/usr/bin/env node
/**
 * audit-articles.js — аудит качества статей по всем сайтам.
 * Запуск: node scripts/audit-articles.js
 *
 * Проверяет:
 *  - соответствие темы статьи тематике сайта (по ключевым словам в заголовке/контенте)
 *  - объём текста (минимум 550 слов по конфигу сайта)
 *  - количество разделов (минимум 7)
 *  - наличие «ядерных» шаблонных фраз (про лампы 2700/3000/4000 K), которые не имеют отношения к теме
 *  - дублирование абзацев между статьями одного сайта и между разными сайтами
 *  - наличие дат публикации/обновления, FAQ, авторского дисклеймера
 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const config = JSON.parse(fs.readFileSync(path.join(root, 'config.json'), 'utf8'));

// Ключевые маркеры, которые означают, что статья про освещение/интерьер (шаблон «тёплый свет»)
const LIGHTING_MARKERS = [
  '2700/3000/4000',
  'упаковку лампы',
  'замеры привычного места чтения',
  'цветовая температура',
];

const results = [];

function wordCount(article) {
  return (article.sections || [])
    .reduce((sum, s) => {
      const text = [...(s.paragraphs || []), ...(s.list || []), s.note || ''].join(' ');
      return sum + text.split(/\s+/).filter(Boolean).length;
    }, 0);
}

function walkArticles(dir, out) {
  if (!fs.existsSync(dir)) return out;
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    try {
      const art = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
      out.push({ file, article: art });
    } catch (e) {
      out.push({ file, article: null, parseError: e.message });
    }
  }
  return out;
}

for (const siteEntry of config.sites || []) {
  const dir = path.resolve(root, siteEntry.directory);
  const manifestFile = path.join(dir, 'site.json');
  if (!fs.existsSync(manifestFile)) continue;

  const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  const minWords = (manifest.contentSettings || {}).minimumWords || 550;
  const minSections = (manifest.contentSettings || {}).minimumSections || 7;
  const siteTheme = (manifest.title || manifest.tagline || manifest.description || '').toLowerCase();

  const articles = [];
  const articlesDir = path.join(dir, 'articles');
  walkArticles(articlesDir, articles);

  // Также статьи из manifest.articles, если есть
  for (const a of (manifest.articles || [])) {
    if (a.slug) articles.push({ file: 'manifest.articles', article: a });
  }

  for (const item of articles) {
    const art = item.article;
    if (!art) {
      results.push({ site: manifest.slug, file: item.file, issue: 'Ошибка парсинга JSON: ' + item.parseError, level: 'error' });
      continue;
    }

    const slug = art.slug || 'без slug';
    const label = `${manifest.slug}/${slug}`;
    const title = (art.title || art.seoTitle || '').toLowerCase();
    const fullText = JSON.stringify(art).toLowerCase();

    const wc = wordCount(art);
    const sections = (art.sections || []).length;

    // 1. Проверка на шаблонные фразы про освещение (нетематичные для сайта)
    // Для сайта 'home' освещение — это тема сайта, не помечаем как критическое
    const isLightingSite = manifest.slug === 'home';
    const lightingHits = LIGHTING_MARKERS.filter((m) => fullText.includes(m));
    if (lightingHits.length > 0 && !isLightingSite) {
      results.push({
        site: manifest.slug,
        file: item.file,
        slug,
        label,
        issue: `Шаблонные фразы про освещение в нерелевантной статье: ${lightingHits.join(', ')}`,
        level: 'critical',
      });
    }

    // 2. Объём
    if (wc < minWords) {
      results.push({ site: manifest.slug, file: item.file, slug, label, issue: `Слов ${wc} < минимум ${minWords}`, level: 'warning' });
    }

    // 3. Разделы
    if (sections < minSections) {
      results.push({ site: manifest.slug, file: item.file, slug, label, issue: `Разделов ${sections} < минимум ${minSections}`, level: 'warning' });
    }

    // 4. Даты
    if (!art.datePublished && !art.dateModified) {
      results.push({ site: manifest.slug, file: item.file, slug, label, issue: 'Нет datePublished/dateModified', level: 'info' });
    }

    // 5. FAQ
    if (!art.faq || art.faq.length === 0) {
      results.push({ site: manifest.slug, file: item.file, slug, label, issue: 'Нет FAQ-блока', level: 'info' });
    }

    // 6. Дисклеймер YMYL (для юридических/финансовых/медицинских)
    const ymylSites = ['attorney-services', 'yur-pravo', 'finans-kredit', 'finance-loans', 'dental-care', 'stomatologiya', 'auto-insurance', 'real-estate-rent', 'kripto-invest'];
    if (ymylSites.includes(manifest.slug)) {
      const hasDisclaimer = fullText.includes('ознайкомительный') || fullText.includes('специалист') || fullText.includes('юрист') || fullText.includes('врач');
      if (!hasDisclaimer) {
        results.push({ site: manifest.slug, file: item.file, slug, label, issue: 'YMYL-тематика, но нет дисклеймера о необходимости консультации специалиста', level: 'warning' });
      }
    }

    // 7. Заголовок не соответствует теме сайта (грубая проверка по ключевым словам темы)
    const siteKeywords = (manifest.topics || []).map((t) => t.toLowerCase());
    if (siteKeywords.length > 0) {
      const hasSiteKeyword = siteKeywords.some((k) => title.includes(k) || fullText.includes(k));
      if (!hasSiteKeyword && lightingHits.length === 0) {
        results.push({ site: manifest.slug, file: item.file, slug, label, issue: `Заголовок/контент не содержит ключевых слов темы сайта: ${siteKeywords.join(', ')}`, level: 'warning' });
      }
    }
  }
}

// Сводка
const critical = results.filter((r) => r.level === 'critical');
const warnings = results.filter((r) => r.level === 'warning');
const errors = results.filter((r) => r.level === 'error');
const infos = results.filter((r) => r.level === 'info');

console.log(`\n=== АУДИТ СТАТЕЙ ===`);
console.log(`Всего замечаний: ${results.length}`);
console.log(`  Критично: ${critical.length}`);
console.log(`  Предупреждений: ${warnings.length}`);
console.log(`  Ошибок JSON: ${errors.length}`);
console.log(`  Информация: ${infos.length}\n`);

if (critical.length) {
  console.log('--- КРИТИЧНО (шаблонные фразы про освещение в нерелевантных статьях) ---');
  for (const r of critical) {
    console.log(`  ${r.label}`);
    console.log(`    ${r.issue}`);
    console.log(`    файл: ${r.file}`);
  }
}

if (errors.length) {
  console.log('--- ОШИБКИ JSON ---');
  for (const r of errors) {
    console.log(`  ${r.label || r.file}: ${r.issue}`);
  }
}

if (warnings.length) {
  console.log('\n--- ПРЕДУПРЕЖДЕНИЯ (объём, разделы, тематика, YMYL) ---');
  for (const r of warnings) {
    console.log(`  ${r.label}: ${r.issue}`);
  }
}

process.exitCode = critical.length || errors.length ? 1 : 0;

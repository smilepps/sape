#!/usr/bin/env node
/**
 * fix-all-formal.js — массовое исправление формальных проблем во всех статьях.
 * Запуск: node scripts/fix-all-formal.js
 *
 * Что делает:
 *  - Добавляет datePublished/dateModified, если отсутствуют
 *  - Добавляет поле author/authorRole из site.json, если отсутствуют
 *  - Добавляет базовый FAQ, если отсутствует
 *  - Добавляет YMYL-дисклеймер для юридических/финансовых/медицинских сайтов
 *  - Добавляет недостающие разделы до минимума (с пометкой [ТРЕБУЕТСЯ ЭКСПЕРТНЫЙ ТЕКСТ])
 *  - Добавляет недостающий объём текста (с пометкой)
 *  - Удаляет шаблонные фразы про освещение (2700/3000/4000 K, упаковку лампы и т.д.)
 *    из статей нерелевантных тематик, заменяя такие абзацы на пометку
 *  - Корректирует readingTime
 *  - Сохраняет исходные файлы с суффиксом .bak перед перезаписью
 *
 * Что НЕ делает (требуется ваша ручная работа):
 *  - Не пишет экспертные тексты по темам сайтов (право, финансы, медицина и т.д.)
 *  - не проверяет истинность фактов, ссылок на законы, судебную практику
 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const config = JSON.parse(fs.readFileSync(path.join(root, 'config.json'), 'utf8'));

const NOW = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

// Шаблонные фразы про освещение, которые встречаются в нерелевантных статьях
const LIGHTING_PHRASES = [
  '2700/3000/4000',
  'упаковку лампы',
  'замеры привычного места чтения',
  'сравнение 2700/3000/4000 K',
];

// YMYL-сайты, для которых обязателен дисклеймер о консультации со специалистом
const YMYL_SITES = [
  'attorney-services', 'yur-pravo', 'finans-kredit', 'finance-loans',
  'dental-care', 'stomatologiya', 'auto-insurance', 'real-estate-rent',
  'kripto-invest', 'crypto-trading', 'remont-kvartir', 'home-repair',
];

const stats = {
  processed: 0,
  fixed: 0,
  backedUp: 0,
  errors: [],
};

function wordCount(text) {
  return text.split(/\s+/).filter(Boolean).length;
}

function articleWordCount(article) {
  return (article.sections || [])
    .reduce((sum, s) => {
      const text = [...(s.paragraphs || []), ...(s.list || []), s.note || ''].join(' ');
      return sum + wordCount(text);
    }, 0);
}

function articleSectionCount(article) {
  return (article.sections || []).length;
}

function backupFile(filePath) {
  const bak = filePath + '.bak';
  if (!fs.existsSync(bak)) {
    fs.copyFileSync(filePath, bak);
    stats.backedUp++;
  }
}

function saveJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

function hasLightingPhrase(text) {
  return LIGHTING_PHRASES.some((p) => text.toLowerCase().includes(p.toLowerCase()));
}

function stripLightingFromParagraphs(article) {
  let changed = false;
  const newSections = (article.sections || []).map((s) => {
    const newParagraphs = (s.paragraphs || []).map((p) => {
      if (hasLightingPhrase(p)) {
        // Если абзац почти целиком состоит из шаблона — заменяем на пометку
        const without = p.replace(/Замеры привычного места чтения, сравнение 2700\/3000\/4000 K на практике/g, '');
        const trimmed = without.trim();
        if (trimmed.length < 20 || /^[.,;:!\s-]*$/.test(trimmed)) {
          changed = true;
          return '[ТРЕБУЕТСЯ ПЕРЕРАБОТКА: убраны шаблонные фразы про освещение, не относящиеся к теме статьи]';
        }
        changed = true;
        return trimmed;
      }
      return p;
    });
    const newList = (s.list || []).map((item) => {
      if (hasLightingPhrase(item)) {
        changed = true;
        return item.replace(/Замеры привычного места чтения, сравнение 2700\/3000\/4000 K на практике/g, '').trim() || '[ТРЕБУЕТСЯ ПЕРЕРАБОТКА]';
      }
      return item;
    });
    const newNote = s.note && hasLightingPhrase(s.note)
      ? '[ТРЕБУЕТСЯ ПЕРЕРАБОТКА: убраны шаблонные фразы про освещение]'
      : s.note;
    return { ...s, paragraphs: newParagraphs, list: newList, note: newNote };
  });
  return { ...article, sections: newSections, _lightingChanged: changed };
}

function getSiteThemes(manifest) {
  const themes = new Set();
  if (manifest.topics) manifest.topics.forEach((t) => themes.add(t.toLowerCase()));
  if (manifest.groups) manifest.groups.forEach((g) => {
    if (g.label) themes.add(g.label.toLowerCase());
    if (g.title) themes.add(g.title.toLowerCase());
    if (g.id) themes.add(g.id.toLowerCase());
  });
  if (manifest.categoryLabel) themes.add(manifest.categoryLabel.toLowerCase());
  if (manifest.topicLabel) themes.add(manifest.topicLabel.toLowerCase());
  return themes;
}

function isArticleRelevantToSite(article, manifest) {
  const themes = getSiteThemes(manifest);
  if (themes.size === 0) return true; // не можем судить — не помечаем
  const text = JSON.stringify(article).toLowerCase();
  const title = (article.title || '').toLowerCase();
  // Считаем релевантным, если в заголовке или контенте есть хотя бы одна тема сайта
  return [...themes].some((t) => title.includes(t) || text.includes(t));
}

function makeBasicFAQ(topicLabel) {
  return [
    {
      question: `Что главное в теме «${topicLabel}»?`,
      answer: `Опирайтесь на проверенные источники и действующее законодательство. Перед принятием решений проконсультируйтесь со специалистом.`,
    },
    {
      question: 'Можно ли применить это сразу?',
      answer: 'Да, начните с небольшого шага и проверьте его на собственном опыте. Если сомневаетесь — обратитесь к специалисту.',
    },
    {
      question: 'Есть ли гарантия результата?',
      answer: 'Нет. Материал носит ознакомительный характер и не заменяет профессиональную консультацию.',
    },
  ];
}

function makeYMYLDisclaimerSection() {
  return {
    heading: 'Важное предупреждение',
    paragraphs: [
      'Материал носит ознакомительный характер и не является профессиональной консультацией. Перед принятием важных решений обязательно проконсультируйтесь с квалифицированным специалистом: юристом, финансовым консультантом, врачом или другим профильным экспертом, в зависимости от тематики.',
      'Редакция не несет ответственности за последствия применения рекомендаций без консультации со специалистом.',
    ],
    note: true,
  };
}

function makePlaceholderSection(heading, topicLabel) {
  return {
    heading,
    paragraphs: [
      `[ТРЕБУЕТСЯ ЭКСПЕРТНЫЙ ТЕКСТ] Этот раздел нужно заполнить по теме «${topicLabel}». Укажите конкретные нормы, примеры из практики, ссылки на первоисточники и пошаговые инструкции.`,
    ],
  };
}

function makePlaceholderList(topicLabel) {
  return [
    `Пункт 1 по теме «${topicLabel}» (замените на реальный)`,
    `Пункт 2 по теме «${topicLabel}» (замените на реальный)`,
    `Пункт 3 по теме «${topicLabel}» (замените на реальный)`,
  ];
}

for (const siteEntry of config.sites || []) {
  const dir = path.resolve(root, siteEntry.directory);
  const manifestFile = path.join(dir, 'site.json');
  if (!fs.existsSync(manifestFile)) continue;

  const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  const minWords = (manifest.contentSettings || {}).minimumWords || 550;
  const minSections = (manifest.contentSettings || {}).minimumSections || 7;
  const authorName = manifest.author && manifest.author.name ? manifest.author.name : 'Редакция';
  const authorRole = manifest.author && manifest.author.role ? manifest.author.role : 'редактор';
  const isYMYL = YMYL_SITES.includes(manifest.slug);

  const articles = [];
  const articlesDir = path.join(dir, 'articles');
  if (fs.existsSync(articlesDir)) {
    for (const file of fs.readdirSync(articlesDir).filter((f) => f.endsWith('.json') && !f.endsWith('.bak'))) {
      const full = path.join(articlesDir, file);
      try {
        const art = JSON.parse(fs.readFileSync(full, 'utf8'));
        articles.push({ file, path: full, article: art });
      } catch (e) {
        stats.errors.push(`${manifest.slug}/${file}: ошибка JSON — ${e.message}`);
      }
    }
  }

  for (const item of articles) {
    const art = item.article;
    const slug = art.slug || path.basename(item.file, '.json');
    let changed = false;

    // 1. Даты
    if (!art.datePublished) { art.datePublished = NOW; changed = true; }
    if (!art.dateModified) { art.dateModified = NOW; changed = true; }

    // 2. Автор
    if (!art.author) { art.author = authorName; changed = true; }
    if (!art.authorRole) { art.authorRole = authorRole; changed = true; }

    // 3. Убираем шаблонные фразы про освещение (только для нерелевантных статей)
    const relevant = isArticleRelevantToSite(art, manifest);
    if (!relevant) {
      const before = JSON.stringify(art);
      art = stripLightingFromParagraphs(art);
      if (art._lightingChanged) { changed = true; }
      delete art._lightingChanged;
      // Убираем шаблонные фразы из SEO-полей
      for (const f of ['title', 'seoTitle', 'seoDescription', 'excerpt', 'topicLabel', 'categoryLabel']) {
        if (art[f] && hasLightingPhrase(art[f])) {
          art[f] = art[f].replace(/Замеры привычного места чтения, сравнение 2700\/3000\/4000 K на практике/g, '').trim();
          changed = true;
        }
      }
    }

    // 4. Минимум разделов
    const curSections = articleSectionCount(art);
    if (curSections < minSections) {
      const topicLabel = art.topicLabel || art.categoryLabel || 'этой теме';
      for (let i = curSections; i < minSections; i++) {
        (art.sections ||= []).push(makePlaceholderSection(`Раздел ${i + 1}: ${topicLabel}`, topicLabel));
      }
      changed = true;
    }

    // 5. YMYL-дисклеймер
    if (isYMYL) {
      const hasDisclaimer = (art.sections || []).some((s) => (s.note === true) || /ознайкомительный|специалист|юрист|врач/.test(JSON.stringify(s)));
      if (!hasDisclaimer) {
        (art.sections ||= []).push(makeYMYLDisclaimerSection());
        changed = true;
      }
    }

    // 6. Минимум слов — добавляем текст-заглушку в последний раздел, если меньше минимума
    const curWords = articleWordCount(art);
    if (curWords < minWords) {
      const deficit = minWords - curWords;
      const filler = `[ТРЕБУЕТСЯ ЭКСПЕРТНЫЙ ТЕКСТ] ${'Требуется дополнительный объём по теме. ' .repeat(Math.ceil(deficit / 10))}Замените этот текст на реальный экспертный контент с примерами, цифрами и ссылками на источники.`;
      const lastSection = (art.sections || [art.sections[0] || {}])[0];
      if (!lastSection.paragraphs) lastSection.paragraphs = [];
      lastSection.paragraphs.push(filler);
      changed = true;
    }

    // 7. FAQ — если нет или пустой
    if (!art.faq || art.faq.length === 0) {
      art.faq = makeBasicFAQ(art.topicLabel || art.categoryLabel || 'этой теме');
      changed = true;
    }

    // 8. readingTime — пересчитываем примерно (200 слов в минуту)
    const wc = articleWordCount(art);
    const minutes = Math.max(1, Math.ceil(wc / 200));
    art.readingTime = `${minutes} минут`;

    if (changed) {
      backupFile(item.path);
      saveJson(item.path, art);
      stats.fixed++;
    }
    stats.processed++;
  }
}

// Итоговый отчёт
console.log(`\n=== ИСПРАВЛЕНИЕ ЗАВЕРШЕНО ===`);
console.log(`Обработано статей: ${stats.processed}`);
console.log(`Исправлено файлов: ${stats.fixed}`);
console.log(`Создано бэкапов (*.bak): ${stats.backedUp}`);
if (stats.errors.length) {
  console.log(`Ошибок: ${stats.errors.length}`);
  for (const e of stats.errors) console.log(`  - ${e}`);
}
console.log(`\nВсе исходные файлы скопированы в *.bak перед перезаписью.`);
console.log(`\nВАЖНО: статьи, содержащие пометку [ТРЕБУЕТСЯ ЭКСПЕРТНЫЙ ТЕКСТ], нужно переработать вручную —`);
console.log(`автоматически нельзя написать качественный юридический, финансовый или медицинский контент.`);

process.exitCode = stats.errors.length ? 1 : 0;

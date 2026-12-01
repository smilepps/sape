'use strict';

// Generate translated overlays for .com sites.
// Source content is mixed Russian/English, so translation uses auto-detection.
// Every overlay is stored in <site>/i18n/<lang>.json and is applied at render time.

const fs = require('node:fs');
const path = require('node:path');
const { translateTexts, flush } = require('./lib/translator');

const ROOT = path.resolve(__dirname, '..');
const CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8'));
const LANGS = ['en', 'zh', 'fr', 'de', 'ja', 'pt', 'es', 'ur', 'hi'];
const SITE_FIELDS = [
  'title', 'tagline', 'description', 'seoTitle', 'seoDescription', 'category', 'about',
  'heroKicker', 'heroTitle', 'heroText', 'heroButton', 'heroImageAlt',
  'featureTitle', 'featureText', 'noteTitle', 'noteText', 'footerNote',
];
const ARTICLE_FIELDS = ['title', 'seoTitle', 'seoDescription', 'excerpt', 'readingTime', 'imageAlt', 'categoryLabel', 'topicLabel'];

function siteDirectories() {
  const seen = new Set();
  const result = [];
  for (const entry of CONFIG.sites || []) {
    const directory = path.resolve(ROOT, entry.directory);
    if (seen.has(directory)) continue;
    const file = path.join(directory, 'site.json');
    if (!fs.existsSync(file)) continue;
    const site = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!String(site.domain || entry.host || '').toLowerCase().endsWith('.com')) continue;
    seen.add(directory);
    result.push({ directory, site });
  }
  return result;
}

function readArticles(directory) {
  const folder = path.join(directory, 'articles');
  if (!fs.existsSync(folder)) return [];
  return fs.readdirSync(folder).filter((name) => name.endsWith('.json')).sort()
    .map((name) => ({ name, article: JSON.parse(fs.readFileSync(path.join(folder, name), 'utf8')) }));
}

function uniquePush(list, value) {
  if (typeof value === 'string' && value.trim() && !list.includes(value)) list.push(value);
}

function collectStrings(site, articles) {
  const strings = [];
  const add = (value) => uniquePush(strings, value);
  for (const key of SITE_FIELDS) add(site[key]);
  if (typeof site.author === 'string') add(site.author);
  if (site.author && typeof site.author === 'object') {
    add(site.author.role);
    for (const item of site.author.bio || []) add(item);
    for (const item of site.author.credentials || []) add(item);
  }
  if (site.contacts) {
    for (const key of ['title', 'intro', 'note', 'address', 'disclosure']) add(site.contacts[key]);
  }
  if (site.privacy) {
    add(site.privacy.title);
    add(site.privacy.intro);
    for (const section of site.privacy.sections || []) {
      add(section.heading);
      for (const paragraph of section.paragraphs || []) add(paragraph);
    }
  }
  for (const category of site.categories || []) {
    add(category.label);
    add(category.description);
  }
  for (const group of site.groups || []) {
    add(group.label);
    add(group.title);
    add(group.description);
  }
  for (const stat of site.stats || []) add(stat.label);
  for (const item of site.faq || []) {
    add(item.question || item.q);
    add(item.answer || item.a);
  }
  for (const topic of site.topics || []) add(typeof topic === 'string' ? topic : topic && (topic.label || topic.title));
  for (const { article } of articles) {
    for (const key of ARTICLE_FIELDS) add(article[key]);
    for (const section of article.sections || []) {
      add(section.heading);
      for (const paragraph of section.paragraphs || []) add(paragraph);
      for (const item of section.list || []) add(item);
      if (typeof section.note === 'string') add(section.note);
    }
    for (const item of article.faq || []) {
      add(item.question || item.q);
      add(item.answer || item.a);
    }
    for (const image of article.images || []) add(image.alt);
    for (const tag of article.tags || []) add(tag);
  }
  return strings;
}

function translatorFor(strings) {
  const map = new Map();
  return {
    set(translated) { strings.forEach((text, index) => map.set(text, translated[index] || text)); },
    tr(value) { return typeof value === 'string' && value.trim() ? (map.get(value) || value) : value; },
  };
}

function hasCyrillic(text) {
  return /[\u0400-\u04FF]/.test(text);
}

// The generated content mixes Russian and English. Sending one source language
// per batch keeps Google from guessing wrong for the whole chunk.
async function translateMixed(strings, lang) {
  const cyrillic = strings.filter((text) => hasCyrillic(text));
  const latin = strings.filter((text) => !hasCyrillic(text));
  const translated = new Map();
  if (cyrillic.length) {
    const values = await translateTexts(cyrillic, lang, { source: 'ru' });
    cyrillic.forEach((text, index) => translated.set(text, values[index]));
  }
  if (latin.length) {
    if (lang === 'en') {
      latin.forEach((text) => translated.set(text, text));
    } else {
      const values = await translateTexts(latin, lang, { source: 'en' });
      latin.forEach((text, index) => translated.set(text, values[index]));
    }
  }
  return strings.map((text) => translated.get(text) ?? text);
}

function buildOverlay(site, articles, tr) {
  const overlay = {
    lang: '',
    generatedAt: new Date().toISOString(),
    site: {},
    categories: [],
    groups: [],
    stats: [],
    faq: [],
    topicLabels: {},
    tagLabels: {},
    articles: {},
  };
  for (const key of SITE_FIELDS) {
    if (typeof site[key] === 'string' && site[key].trim()) overlay.site[key] = tr.tr(site[key]);
  }
  if (typeof site.author === 'string') {
    overlay.site.authorText = tr.tr(site.author);
  } else if (site.author) {
    overlay.site.author = {};
    if (site.author.role) overlay.site.author.role = tr.tr(site.author.role);
    if (Array.isArray(site.author.bio)) overlay.site.author.bio = site.author.bio.map((item) => tr.tr(item));
    if (Array.isArray(site.author.credentials)) overlay.site.author.credentials = site.author.credentials.map((item) => tr.tr(item));
  }
  if (site.contacts) {
    overlay.site.contacts = { ...site.contacts };
    for (const key of ['title', 'intro', 'note', 'address', 'disclosure']) {
      if (site.contacts[key]) overlay.site.contacts[key] = tr.tr(site.contacts[key]);
    }
  }
  if (site.privacy) {
    overlay.site.privacy = { title: tr.tr(site.privacy.title), intro: tr.tr(site.privacy.intro) };
    if (Array.isArray(site.privacy.sections)) {
      overlay.site.privacy.sections = site.privacy.sections.map((section) => ({
        heading: tr.tr(section.heading),
        paragraphs: (section.paragraphs || []).map((text) => tr.tr(text)),
      }));
    }
  }
  overlay.categories = (site.categories || []).map((category) => ({
    label: tr.tr(category.label),
    description: tr.tr(category.description),
  }));
  overlay.groups = (site.groups || []).map((group) => ({
    label: tr.tr(group.label),
    title: tr.tr(group.title),
    description: tr.tr(group.description),
  }));
  overlay.stats = (site.stats || []).map((stat) => ({ label: tr.tr(stat.label) }));
  overlay.faq = (site.faq || []).map((item) => ({
    question: tr.tr(item.question || item.q),
    answer: tr.tr(item.answer || item.a),
  }));
  const topics = new Set();
  for (const topic of site.topics || []) topics.add(typeof topic === 'string' ? topic : topic && (topic.label || topic.title));
  for (const category of site.categories || []) for (const topic of category.topics || []) topics.add(topic);
  for (const { article } of articles) {
    if (article.topic) topics.add(article.topic);
    if (article.topicLabel) topics.add(article.topicLabel);
  }
  for (const topic of topics) overlay.topicLabels[topic] = tr.tr(topic);

  const tags = new Set();
  for (const { article } of articles) for (const tag of article.tags || []) tags.add(tag);
  for (const tag of tags) overlay.tagLabels[tag] = tr.tr(tag);

  for (const { article } of articles) {
    const item = {};
    for (const key of ARTICLE_FIELDS) {
      if (typeof article[key] === 'string' && article[key].trim()) item[key] = tr.tr(article[key]);
    }
    if (Array.isArray(article.sections)) {
      item.sections = article.sections.map((section) => {
        const result = {};
        if (section.heading) result.heading = tr.tr(section.heading);
        if (Array.isArray(section.paragraphs)) result.paragraphs = section.paragraphs.map((text) => tr.tr(text));
        if (Array.isArray(section.list)) result.list = section.list.map((text) => tr.tr(text));
        if (typeof section.note === 'string') result.note = tr.tr(section.note);
        return result;
      });
    }
    if (Array.isArray(article.faq)) {
      item.faq = article.faq.map((entry) => (entry.question !== undefined
        ? { question: tr.tr(entry.question), answer: tr.tr(entry.answer) }
        : { q: tr.tr(entry.q), a: tr.tr(entry.a) }));
    }
    if (Array.isArray(article.images)) item.images = article.images.map((image) => ({ alt: tr.tr(image.alt) }));
    overlay.articles[article.slug] = item;
  }
  return overlay;
}

async function main() {
  const only = process.argv.find((arg) => arg.startsWith('--only='));
  const onlyLang = process.argv.find((arg) => arg.startsWith('--lang='));
  const targetDir = only ? only.slice('--only='.length) : '';
  const targetLanguages = onlyLang ? [onlyLang.slice('--lang='.length)] : LANGS;
  const sites = siteDirectories().filter((item) => !targetDir || item.directory.endsWith(path.sep + targetDir) || path.basename(item.directory) === targetDir);
  console.log(`Translating ${sites.length} site(s) into ${targetLanguages.length} languages`);

  for (const [siteIndex, { directory, site }] of sites.entries()) {
    const articles = readArticles(directory);
    const strings = collectStrings(site, articles);
    const i18nDir = path.join(directory, 'i18n');
    fs.mkdirSync(i18nDir, { recursive: true });
    console.log(`[${siteIndex + 1}/${sites.length}] ${path.basename(directory)}: ${articles.length} articles, ${strings.length} strings`);

    // Translate language by language; the translator limits concurrent HTTP requests.
    for (const lang of targetLanguages) {
      const output = path.join(i18nDir, `${lang}.json`);
      process.stdout.write(`  ${lang} ... `);
      const started = Date.now();
      const translated = await translateMixed(strings, lang);
      const tr = translatorFor(strings);
      tr.set(translated);
      const overlay = buildOverlay(site, articles, tr);
      overlay.lang = lang;
      fs.writeFileSync(output, `${JSON.stringify(overlay, null, 2)}\n`, 'utf8');
      const missing = strings.filter((text, index) => translated[index] === text).length;
      console.log(`${((Date.now() - started) / 1000).toFixed(0)}s${missing ? ` (${missing} fallback)` : ''}`);
      flush();
    }
  }
  flush();
  console.log('Done.');
}

main().catch((error) => {
  console.error(error);
  flush();
  process.exitCode = 1;
});

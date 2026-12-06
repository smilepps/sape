'use strict';

// SEO-модуль: генерирует robots.txt, sitemap.xml, RSS, считает аудит контента
// и подбирает задания для «микро-НЧ» статей и обновления старых материалов.
// Всё, что видит поисковик, собирается здесь, чтобы правила можно было проверить.

const path = require('node:path');
const { isoDate, daysAgo, readDataJson, writeDataJson, adsTxtLines } = require('./common');

function escapeXml(value) {
  return String(value ?? '').replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]);
}

function languagePrefix(site) {
  const lang = String(site.lang || '').toLowerCase();
  const isCom = String(site.domain || site.host || '').toLowerCase().endsWith('.com');
  return isCom && lang && lang !== 'en' ? `/${lang}` : '';
}

function normalizeTerm(value) {
  return String(value || '').toLocaleLowerCase('ru').replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function wordCount(text) {
  return (String(text || '').trim().match(/[\p{L}\p{N}]+/gu) || []).length;
}

function articleText(article) {
  const parts = [article.title, article.excerpt];
  for (const section of article.sections || []) {
    parts.push(section.heading || '');
    parts.push(...(section.paragraphs || []));
    parts.push(...(section.list || []));
  }
  return parts.join(' \n ');
}

function shingleSet(text, size = 5) {
  const words = normalizeTerm(text).split(' ').filter(Boolean);
  const set = new Set();
  for (let i = 0; i + size <= words.length; i++) set.add(words.slice(i, i + size).join(' '));
  return set;
}

function similarity(a, b) {
  const one = shingleSet(a), two = shingleSet(b);
  if (!one.size || !two.size) return 0;
  let shared = 0;
  for (const item of one) if (two.has(item)) shared++;
  return shared / Math.min(one.size, two.size);
}

function publishedArticles(site) {
  return (site.articles || []).filter((article) => article && article.slug && article.title);
}

function lastModified(article) {
  return article.dateModified || article.datePublished || '';
}

// ---------- Публичные файлы для поисковых систем ----------

function buildRobots({ site, origin, disallowAll = false }) {
  const lines = ['# robots.txt для ' + (site.canonicalUrl || site.host || site.domain)];
  lines.push('User-agent: *');
  if (disallowAll) {
    lines.push('Disallow: /');
  } else {
    lines.push('Disallow: /_sape/');
    lines.push('Disallow: /search');
    lines.push('Allow: /assets/');
  }
  lines.push('');
  if (!disallowAll && origin) {
    lines.push(`Sitemap: ${origin}/sitemap.xml`);
    lines.push(`Sitemap: ${origin}/sitemap-images.xml`);
  }
  // Host указываем только для русскоязычной зоны, как рекомендует Яндекс Вебмастер.
  if (!disallowAll && origin && site.yandexHost !== false) {
    const host = new URL(origin).host;
    lines.push('', `Host: ${host}`);
  }
  lines.push('Crawl-delay: 1');
  return `${lines.join('\n')}\n`;
}

function sitemapUrls(site, origin) {
  const now = isoDate();
  const prefix = languagePrefix(site);
  const urls = [{ loc: `${origin}${prefix}/`, priority: '1.0', changefreq: 'daily', lastmod: now }];
  for (const page of ['about', 'author', 'contacts', 'privacy', 'faq']) {
    urls.push({ loc: `${origin}${prefix}/${page}`, priority: '0.4', changefreq: 'monthly', lastmod: now });
  }
  for (const topic of site.topics || []) {
    urls.push({ loc: `${origin}${prefix}/topic/${encodeURIComponent(String(topic).toLocaleLowerCase('ru').replace(/\s+/g, '-'))}`, priority: '0.5', changefreq: 'weekly', lastmod: now });
  }
  for (const article of publishedArticles(site)) {
    urls.push({
      loc: `${origin}${prefix}/article/${encodeURIComponent(article.slug)}`,
      priority: '0.8',
      changefreq: 'weekly',
      lastmod: isoDate(lastModified(article)) || now,
      images: article.image ? [article.image] : [],
    });
  }
  return urls;
}

function buildSitemap(site, origin) {
  const body = sitemapUrls(site, origin).map((item) => `<url><loc>${escapeXml(item.loc)}</loc><lastmod>${item.lastmod}</lastmod><changefreq>${item.changefreq}</changefreq><priority>${item.priority}</priority></url>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

function buildImageSitemap(site, origin) {
  const prefix = languagePrefix(site);
  const body = publishedArticles(site)
    .filter((article) => article.image && article.imageAlt)
    .map((article) => `<url><loc>${escapeXml(`${origin}${prefix}/article/${encodeURIComponent(article.slug)}`)}</loc><image:image><image:loc>${escapeXml(new URL(article.image, `${origin}/`).href)}</image:loc><image:title>${escapeXml(article.imageAlt || article.title)}</image:title></image:image></url>`)
    .join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<image:imageindex xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${body}\n</image:imageindex>\n`;
}

function buildRss(site, origin, limit = 20) {
  const prefix = languagePrefix(site);
  const items = publishedArticles(site).slice().sort((a, b) => String(lastModified(b)).localeCompare(String(lastModified(a)))).slice(0, limit)
    .map((article) => `<item><title>${escapeXml(article.title)}</title><link>${escapeXml(`${origin}${prefix}/article/${encodeURIComponent(article.slug)}`)}</link><guid isPermaLink="true">${escapeXml(`${origin}${prefix}/article/${encodeURIComponent(article.slug)}`)}</guid><pubDate>${new Date(lastModified(article) || Date.now()).toUTCString()}</pubDate><description>${escapeXml(article.excerpt || '')}</description></item>`)
    .join('');
  const title = site.brand || site.title;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${escapeXml(title)}</title><link>${escapeXml(`${origin}${prefix}/`)}</link><description>${escapeXml(site.seoDescription || site.description || title)}</description><language>${escapeXml(site.lang || 'ru')}</language>${items}</channel></rss>\n`;
}

// ---------- Аудит «белого» состояния сайта ----------

function titleIssues(article) {
  const issues = [];
  const title = String(article.seoTitle || article.title || '');
  const description = String(article.seoDescription || article.excerpt || '');
  if (title.length < 25) issues.push('слишком короткий title');
  if (title.length > 85) issues.push('title длиннее 85 символов — поисковик обрежет');
  if (description.length < 60) issues.push('описание search snippet короче 60 символов');
  if (description.length > 200) issues.push('description длиннее 200 символов');
  return issues;
}

function auditSite(site, { minimumWords = 550, minimumSections = 7, staleAfterDays = 120, faq = [] } = {}) {
  const articles = publishedArticles(site);
  const issues = [];
  const stats = { articles: articles.length, words: 0, withDate: 0, withFaq: 0, withListOrTable: 0, stale: 0, commercialLinks: 0 };
  const titles = new Map();

  for (const article of articles) {
    const text = articleText(article);
    const words = wordCount(text);
    stats.words += words;
    const problems = [];
    if (words < minimumWords) problems.push(`${words} слов — ниже редакционного минимума ${minimumWords}`);
    if ((article.sections || []).length < minimumSections) problems.push(`разделов ${(article.sections || []).length} — меньше ${minimumSections}`);
    if (!article.imageAlt) problems.push('нет alt у обложки');
    problems.push(...titleIssues(article));
    if (article.datePublished) stats.withDate++; else problems.push('нет datePublished в данных статьи');
    if (article.faq?.length) stats.withFaq++;
    const rich = (article.sections || []).some((section) => (section.list?.length || 0) > 1 || section.table);
    if (rich) stats.withListOrTable++; else problems.push('нет ни списка, ни таблицы — сниппет бедный');
    const age = daysAgo(lastModified(article) || article.datePublished);
    if (age === null) problems.push('неизвестна дата публикации');
    else if (age > staleAfterDays) { problems.push(`материалу ${age} дней — пора обновить (свежесть влияет на ИКС)`); stats.stale++; }
    const normalized = normalizeTerm(article.title);
    if (titles.has(normalized)) problems.push(`повтор заголовка со статьёй «${titles.get(normalized)}»`);
    else titles.set(normalized, article.slug);
    if (article.commercialLink) stats.commercialLinks++;
    if (problems.length) issues.push({ site: site.slug, slug: article.slug, title: article.title, problems });
  }

  // Почти одинаковые тексты: риск склейки и «сателлитного» вида.
  const sorted = articles.slice().sort((a, b) => a.slug.localeCompare(b.slug));
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const score = similarity(articleText(sorted[i]), articleText(sorted[j]));
      if (score > 0.45) issues.push({ site: site.slug, slug: sorted[j].slug, title: sorted[j].title, problems: [`текст на ${Math.round(score * 100)}% совпадает с «${sorted[i].slug}» — перепишите`] });
    }
  }

  if (!faq.length) issues.push({ site: site.slug, slug: null, title: 'Блок FAQ', problems: ['нет вопросов и ответов для разметки FAQPage и блока «Вопросы и ответы»'] });
  if (!adsTxtLines(site).length) issues.push({ site: site.slug, slug: null, title: 'ads.txt', problems: ['нет строк ads.txt — рекламные площадки могут не принять сайт'] });
  if (!site.canonicalUrl) issues.push({ site: site.slug, slug: null, title: 'canonical', problems: ['не заполнен canonicalUrl: сайт живёт на localhost, поисковики его не индексируют'] });

  const averageWords = articles.length ? Math.round(stats.words / articles.length) : 0;
  return {
    site: site.slug,
    host: site.host || site.domain,
    stats: { ...stats, averageWords, faqItems: faq.length, adsTxtEntries: adsTxtLines(site).length },
    issues,
    healthy: issues.length === 0,
  };
}

// ---------- Обновление старых материалов ----------

function pickRefreshCandidates(site, { staleAfterDays = 120, limit = 3 } = {}) {
  return publishedArticles(site)
    .map((article) => ({ article, age: daysAgo(lastModified(article) || article.datePublished) }))
    .filter((item) => item.age !== null && item.age > staleAfterDays)
    .sort((a, b) => b.age - a.age)
    .slice(0, limit)
    .map((item) => ({
      slug: item.article.slug,
      title: item.article.title,
      ageDays: item.age,
      lastModified: lastModified(item.article),
      headings: (item.article.sections || []).map((section) => section.heading).slice(0, 10),
    }));
}

// ---------- Планы «микро-НЧ» статей ----------

function slugify(value) {
  const map = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
  return String(value || '').toLocaleLowerCase('ru').split('').map((c) => map[c] ?? c).join('')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70);
}

function usedKeywords(siteSlug) {
  const file = path.join('used-keywords.json');
  const data = readDataJson(file, { used: {} });
  return new Set((data.used || {})[siteSlug] || []);
}

function markKeywordUsed(siteSlug, keyword) {
  const data = readDataJson(path.join('used-keywords.json'), { used: {} });
  data.used ||= {};
  const list = new Set(data.used[siteSlug] || []);
  list.add(String(keyword || '').trim());
  data.used[siteSlug] = [...list];
  data.updatedAt = new Date().toISOString();
  writeDataJson(path.join('used-keywords.json'), data);
}

// Берёт из пула низкочастотных запросов ещё не использованные и превращает их в техзадания.
function buildLowfreqBriefs(site, pool, { count = 5 } = {}) {
  const used = usedKeywords(site.slug);
  const slugs = new Set(publishedArticles(site).map((article) => article.slug));
  const briefs = [];
  for (const entry of pool.keywords || []) {
    if (briefs.length >= count) break;
    const keyword = String(entry.query || entry.keyword || '').trim();
    if (!keyword || used.has(keyword)) continue;
    let slug = slugify(entry.slug || keyword);
    if (!slug || slugs.has(slug)) slug = `${slug || 'material'}-${briefs.length + 1}`;
    if (slugs.has(slug)) continue;
    slugs.add(slug);
    briefs.push({
      keyword,
      slug,
      intent: String(entry.intent || 'как выбрать и настроить дома'),
      angle: String(entry.angle || 'пошаговый разбор с реальными ограничениями и ценами «в среднем по рынку»'),
      cluster: String(entry.cluster || 'общая тема сайта'),
      wordTarget: Number(entry.words) || 700,
      questionHint: String(entry.question || `${keyword}: что делать на практике`),
    });
  }
  return briefs;
}

module.exports = {
  escapeXml, normalizeTerm, wordCount, articleText, similarity, publishedArticles, lastModified,
  buildRobots, buildSitemap, buildImageSitemap, buildRss, sitemapUrls,
  auditSite, pickRefreshCandidates, buildLowfreqBriefs, usedKeywords, markKeywordUsed, slugify,
};

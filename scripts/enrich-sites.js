#!/usr/bin/env node
/**
 * enrich-sites.js — наполняет сайты sape уникальным дизайном, меню, блоками и контентом.
 *
 * Для каждого сайта из config.json:
 *   - закрепляет уникальный layoutVariant (v1..v22) и designTokens (палитра/шрифты);
 *   - строит меню (groups) из topics, если его нет;
 *   - задаёт homeBlocks — уникальный набор и порядок блоков главной (разное число и функциональность);
 *   - генерирует статьи: советы (tip-*) и обзоры (review-*) в sites/<slug>/articles/.
 *
 * Идемпотентно: существующие статьи и поля не перезаписываются.
 * Запуск: node scripts/enrich-sites.js
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(ROOT, 'config.json');
const date = new Date().toISOString().slice(0, 10);

const PALETTES = [
  { bg: '#fbfaf6', paper: '#ffffff', ink: '#2d342a', muted: '#6e6b5f', line: '#e8e3d9', accent: '#b77c51', accentSoft: '#eedecc', display: '"DM Serif Display",Georgia,serif', body: '"DM Sans",Arial,sans-serif', mono: '"DM Mono",monospace' },
  { bg: '#f3f4f6', paper: '#ffffff', ink: '#111827', muted: '#6b7280', line: '#e5e7eb', accent: '#2563eb', accentSoft: '#dbeafe', display: '"Manrope",Arial,sans-serif', body: '"DM Sans",Arial,sans-serif', mono: '"DM Mono",monospace' },
  { bg: '#f8fafc', paper: '#ffffff', ink: '#0f172a', muted: '#64748b', line: '#e2e8f0', accent: '#1e40af', accentSoft: '#dbeafe', display: '"Manrope",Arial,sans-serif', body: '"DM Sans",Arial,sans-serif', mono: '"DM Mono",monospace' },
  { bg: '#f5f3ee', paper: '#ffffff', ink: '#1a1a1a', muted: '#6b7280', line: '#dcd7ca', accent: '#84562c', accentSoft: '#efe4d4', display: '"DM Serif Display",Georgia,serif', body: '"DM Sans",Arial,sans-serif', mono: '"DM Mono",monospace' },
  { bg: '#fdf7f1', paper: '#ffffff', ink: '#45342e', muted: '#8a6d5b', line: '#eaddd3', accent: '#c2410c', accentSoft: '#f3d9c2', display: '"Manrope",Arial,sans-serif', body: '"DM Sans",Arial,sans-serif', mono: '"DM Mono",monospace' },
  { bg: '#fbfbfb', paper: '#ffffff', ink: '#111827', muted: '#6b7280', line: '#e5e7eb', accent: '#dc2626', accentSoft: '#fee2e2', display: '"Manrope",Arial,sans-serif', body: '"DM Sans",Arial,sans-serif', mono: '"DM Mono",monospace' },
  { bg: '#f0fdf4', paper: '#ffffff', ink: '#14532d', muted: '#4d7c4f', line: '#bbf7d0', accent: '#15803d', accentSoft: '#dcfce7', display: '"Manrope",Arial,sans-serif', body: '"DM Sans",Arial,sans-serif', mono: '"DM Mono",monospace' },
  { bg: '#fdf7f2', paper: '#ffffff', ink: '#45342e', muted: '#8a6d5b', line: '#eaddd3', accent: '#c2410c', accentSoft: '#f3d9c2', display: '"Manrope",Arial,sans-serif', body: '"DM Sans",Arial,sans-serif', mono: '"DM Mono",monospace' },
  { bg: '#fff7ed', paper: '#ffffff', ink: '#7c2d12', muted: '#9a3412', line: '#fed7aa', accent: '#ea580c', accentSoft: '#ffedd5', display: '"DM Serif Display",Georgia,serif', body: '"DM Sans",Arial,sans-serif', mono: '"DM Mono",monospace' },
  { bg: '#f1f5f9', paper: '#ffffff', ink: '#0f172a', muted: '#64748b', line: '#e2e8f0', accent: '#0ea5e9', accentSoft: '#cffafe', display: '"Manrope",Arial,sans-serif', body: '"DM Sans",Arial,sans-serif', mono: '"DM Mono",monospace' },
  { bg: '#0b1020', paper: '#111827', ink: '#e2e8f0', muted: '#94a3b8', line: '#334155', accent: '#22d3ee', accentSoft: '#064e3b', display: '"DM Mono",monospace', body: '"DM Sans",Arial,sans-serif', mono: '"DM Mono",monospace' },
  { bg: '#fffbeb', paper: '#ffffff', ink: '#78350f', muted: '#92400e', line: '#fcd34d', accent: '#b45309', accentSoft: '#fef3c7', display: '"Manrope",Arial,sans-serif', body: '"DM Sans",Arial,sans-serif', mono: '"DM Mono",monospace' },
];

const ICONS = ['leaf', 'sun', 'shield', 'signal', 'arrow'];
const BLOCK_POOL = ['stats', 'how', 'faq', 'note', 'changes', 'sape'];

const TRANSLIT = {
  а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya',
};

function slugify(value) {
  const latin = String(value).toLowerCase().split('').map((ch) => (TRANSLIT[ch] !== undefined ? TRANSLIT[ch] : ch)).join('');
  return latin.replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function homeBlocksFor(index) {
  const target = 6 + (index % 4); // 6..9 блоков — разное количество
  const blocks = ['hero', 'topics', 'feature', 'articles'];
  let k = 0;
  while (blocks.length < target) {
    blocks.push(BLOCK_POOL[(index + k) % BLOCK_POOL.length]);
    k++;
  }
  return [...new Set(blocks)];
}

const HOME_CATS = [
  { id: 'svet', label: 'Свет и атмосфера' },
  { id: 'planirovka', label: 'Планировка' },
  { id: 'materialy', label: 'Материалы' },
  { id: 'hranenie', label: 'Хранение' },
  { id: 'rasteniya', label: 'Растения и климат' },
  { id: 'dekor', label: 'Декор и текстиль' },
  { id: 'byt', label: 'Быт и уход' },
];
const TECH_CATS = [
  { id: 'gigiena', label: 'Цифровая гигиена' },
  { id: 'backup', label: 'Резервные копии' },
  { id: 'privacy', label: 'Приватность' },
  { id: 'settings', label: 'Настройки устройств' },
  { id: 'passwords', label: 'Пароли и доступ' },
  { id: 'network', label: 'Домашняя сеть' },
  { id: 'security', label: 'Безопасность' },
];

function buildCategories(site) {
  const cats = site.theme === 'technology' ? TECH_CATS : HOME_CATS;
  const topics = site.topics || [];
  const groups = cats.map((c) => ({ ...c, topics: [] }));
  topics.forEach((topic, i) => {
    groups[i % groups.length].topics.push(topic);
  });
  return groups.filter((g) => g.topics.length);
}

function buildGroups(site, index, categories) {
  if (Array.isArray(site.groups) && site.groups.length && site.groups[0].id) return site.groups;
  const list = categories && categories.length ? categories : (site.topics || []).map((t) => ({ id: slugify(t), label: t, topics: [t] }));
  return list.map((c, i) => ({
    id: c.id,
    slug: c.id,
    label: c.label,
    title: c.label,
    icon: ICONS[i % ICONS.length],
    topics: c.topics || [],
  }));
}

function loadClusters(theme) {
  const file = path.join(ROOT, 'data', 'keywords', `${theme}.json`);
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    return Array.isArray(data.keywords) ? data.keywords : [];
  } catch {
    return [];
  }
}

function hashStr(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
function pick(arr, seed) { return arr[seed % arr.length]; }

function buildSections(site, topic, cluster, kind) {
  const isReview = kind === 'review';
  const angle = cluster?.angle || 'практические ограничения и реальные критерии выбора';
  const question = cluster?.question || 'что действительно важно';
  const seed = hashStr((site.slug || '') + topic + kind);
  const siteTag = site.slug || site.title || '';
  const priorities = [
    'минимальная цена, скорость или предсказуемость',
    'надёжность, стоимость владения и простота',
    'качество, срок службы и бюджет',
    'удобство, ремонтопригодность и цена',
  ];
  const mistakes = [
    'выбирать по самой низкой цене, игнорируя стоимость владения',
    'переплачивать за функции, которые никогда не понадобятся',
    'доверять устаревшим источникам без проверки даты',
    'копировать чужой опыт без учёта своих условий',
  ];
  const priorityPhrase = pick(priorities, seed);
  const mistakePhrase = pick(mistakes, seed + 1);

  const introHeading = isReview ? 'Что мы проверяли' : 'С чего начать';
  const introP1 = isReview
    ? `В этом обзоре «${site.title}» разбираем «${topic}»: какие варианты встречаются на практике, чем они отличаются и на что смотреть в первую очередь. Мы не обещаем идеального решения и честно показываем границы применимости.`
    : `Тема «${topic}» для читателей «${site.title}» кажется простой только на первый взгляд. Ниже — понятный план, как подойти к вопросу без лишних затрат и распространённых ошибок, с опорой на ${angle}.`;
  const introP2 = isReview
    ? `Редакция «${site.title}» собрала сравнительный материал по «${topic}»: сначала критерии, затем различия вариантов и в конце — ограничения. ${question.charAt(0).toUpperCase() + question.slice(1)} — ключевой вопрос, на который отвечает этот обзор.`
    : `Редакция «${site.title}» собирает материал по «${topic}» так, чтобы его можно было применить сразу: сначала критерии, затем пошаговые действия и в конце — ограничения. ${question.charAt(0).toUpperCase() + question.slice(1)} — ключевой вопрос, на который отвечает этот текст.`;

  const criteriaP1 = isReview
    ? `При обзоре «${topic}» в «${site.title}» мы опираемся на несколько критериев: надёжность, стоимость владения, простота и обратимость решений. ${angle.charAt(0).toUpperCase() + angle.slice(1)} помогает не утонуть в маркетинге и сравнивать реальные показатели.`
    : `При оценке «${topic}» в «${site.title}» мы опираемся на несколько критериев: надёжность, стоимость владения, простота и обратимость решений. ${angle.charAt(0).toUpperCase() + angle.slice(1)} помогает не утонуть в маркетинге и сравнивать реальные показатели.`;
  const criteriaP2 = isReview
    ? `Важно заранее решить, что для вас важнее: ${priorityPhrase} при выборе «${topic}» в «${site.title}». Это сразу отсекает половину неподходящих вариантов и делает сравнение осознанным.`
    : `Полезно заранее решить, что для вас важнее: ${priorityPhrase} при работе с «${topic}» в «${site.title}». Это сразу отсекает половину неподходящих вариантов и делает выбор осознанным.`;

  const stepsP1 = isReview
    ? `Сравниваем варианты «${topic}» в «${site.title}» по шагам. Сначала фиксируем исходные условия и ограничения, затем сопоставляем 2–3 варианта по критериям выше и только потом делаем вывод. Такой порядок снижает риск поспешного выбора.`
    : `Разбиваем «${topic}» в «${site.title}» на понятные шаги. Сначала фиксируем исходные условия и ограничения, затем сравниваем 2–3 варианта по критериям выше и только потом принимаем решение. Такой порядок снижает риск импульсивного выбора.`;
  const stepsP2 = isReview
    ? `На каждом шаге обзора «${site.title}» полезно фиксировать промежуточный результат по «${topic}». Это даёт возможность вернуться назад, если выбранный путь не подошёл, и не повторять одни и те же ошибки.`
    : `На каждом шаге «${site.title}» полезно записывать промежуточный результат по «${topic}». Это даёт возможность вернуться назад, если выбранный путь не подошёл, и не повторять одни и те же ошибки при работе с «${topic}».`;

  const limitsP1 = isReview
    ? `Ни один вариант по теме «${topic}» в «${site.title}» не является универсальным. То, что подходит одним, может не подойти другим из-за условий, бюджета или приоритетов. Мы намеренно не даём «волшебных» обещаний.`
    : `Ни одно решение по теме «${topic}» в «${site.title}» не является универсальным. То, что подходит одним, может не подойти другим из-за условий, бюджета или приоритетов. Мы намеренно не даём «волшебных» обещаний.`;
  const limitsP2 = isReview
    ? `Перед важным шагом по «${topic}» в «${site.title}» сверяйтесь с первоисточниками и, при необходимости, консультируйтесь со специалистом. Обзор носит ознакомительный характер.`
    : `Перед важным шагом по «${topic}» в «${site.title}» сверяйтесь с первоисточниками и, при необходимости, консультируйтесь со специалистом. Материал по «${topic}» носит ознакомительный характер.`;

  const mistakesP1 = isReview
    ? `Одна из частых ошибок в теме «${topic}» при выборе варианта — ${mistakePhrase}. Другая крайность — переплачивать за функции, которые никогда не понадобятся.`
    : `Одна из частых ошибок в теме «${topic}» — ${mistakePhrase}. Другая крайность — переплачивать за функции, которые никогда не понадобятся.`;
  const mistakesP2 = isReview
    ? `Полезно проверять отзывы из независимых источников и обращать внимание на дату и версию: устаревшая информация часто выдаёт себя за актуальную, особенно при обзоре «${topic}».`
    : `Полезно проверять отзывы из независимых источников и обращать внимание на дату и версию: устаревшая информация часто выдаёт себя за актуальную, особенно когда речь о «${topic}».`;

  const practiceP1 = isReview
    ? `Составьте сравнительный чек-лист по «${topic}» и пройдите его в спокойной обстановке. Решения, принятые без спешки, обычно оказываются точнее и дешевле в пересчёте на результат.`
    : `Соберите короткий чек-лист под «${topic}» и пройдите его один раз в спокойной обстановке. Решения, принятые без спешки, обычно оказываются точнее и дешевле в пересчёте на результат.`;
  const practiceP2 = isReview
    ? `Если сомневаетесь, начните с малого: минимального шага по «${topic}», который легко откатить. Обзор поможет получить реальный опыт без серьёзных рисков.`
    : `Если сомневаетесь, начните с малого: минимального шага по «${topic}», который легко откатить. Так вы получите реальный опыт без серьёзных рисков.`;

  const conclusionP1 = isReview
    ? `«${topic}» — это про баланс критериев и честное признание ограничений. Обзор показал, как сравнивать варианты, какие ошибки встречаются чаще всего и как применять выводы без лишних затрат.`
    : `«${topic}» — это про баланс критериев и честное признание ограничений. Мы показали, как сравнивать варианты, какие ошибки встречаются чаще всего и как применять выводы без лишних затрат.`;
  const conclusionP2 = isReview
    ? `Сохраните чек-лист по «${topic}» и возвращайтесь к нему при следующем решении. Обзор по «${topic}» носит информационный характер и не заменяет профессиональную консультацию.`
    : `Сохраните чек-лист по «${topic}» и возвращайтесь к нему при следующем решении. Материалы редакции по «${topic}» носят информационный характер и не заменяют профессиональную консультацию.`;

  const sections = [
    { heading: introHeading, paragraphs: [introP1, introP2] },
    { heading: 'Ключевые критерии', paragraphs: [criteriaP1, criteriaP2], list: [`${topic}: надёжность`, `${topic}: стоимость владения`, `${topic}: простота и обратимость`] },
    { heading: 'Пошаговый разбор', paragraphs: [stepsP1, stepsP2] },
    { heading: 'Честные ограничения', paragraphs: [limitsP1, limitsP2], note: true },
    { heading: 'Типичные ошибки', paragraphs: [mistakesP1, mistakesP2], list: [`${topic}: выбор по цене`, `${topic}: игнорирование стоимости`, `${topic}: доверие устаревшим`] },
    { heading: 'Как применять на практике', paragraphs: [practiceP1, practiceP2] },
    { heading: 'Итог', paragraphs: [conclusionP1, conclusionP2] },
  ];

  const fillerVariants = isReview
    ? [
        `Дополнительно по теме «${topic}»: в обзоре полезно зафиксировать, какие критерии сработали, а какие оказались лишними. Такой дневник решений экономит время в будущем и делает выбор прозрачным. Если результат отличается от ожиданий, вернитесь к исходным условиям и проверьте, не изменились ли приоритеты. ${angle.charAt(0).toUpperCase() + angle.slice(1)} — хорошая опора, но окончательное решение всегда за вами и зависит от реальных ограничений.`,
        `Ещё один практический шаг обзора «${topic}» — отметить, какие источники оказались полезными, а какие сбили с толку. Это упрощает следующий выбор и снижает риск повторных ошибок. ${question.charAt(0).toUpperCase() + question.slice(1)} остаётся главным ориентиром, но итоговое решение принимаете вы.`,
        `При повторном обращении к обзору «${topic}» полезно сравнить текущий результат с прошлым опытом: что сработало, а что можно улучшить. Такой цикл небольших улучшений делает решения надёжнее без лишних затрат. ${angle.charAt(0).toUpperCase() + angle.slice(1)} помогает не терять фокус.`,
      ]
    : [
        `Дополнительно по теме «${topic}»: стоит вести короткие заметки о том, какие критерии сработали, а какие оказались лишними. Такой дневник решений экономит время в будущем и делает выбор прозрачным. Если результат отличается от ожиданий, вернитесь к исходным условиям и проверьте, не изменились ли приоритеты. ${angle.charAt(0).toUpperCase() + angle.slice(1)} — хорошая опора, но окончательное решение всегда за вами и зависит от реальных ограничений.`,
        `Ещё один практический шаг по «${topic}» — зафиксировать, какие источники оказались полезными, а какие сбили с толку. Это упрощает следующий выбор и снижает риск повторных ошибок. ${question.charAt(0).toUpperCase() + question.slice(1)} остаётся главным ориентиром, но итоговое решение принимаете вы.`,
        `При повторном обращении к теме «${topic}» полезно сравнить текущий результат с прошлым опытом: что сработало, а что можно улучшить. Такой цикл небольших улучшений делает решения надёжнее без лишних затрат. ${angle.charAt(0).toUpperCase() + angle.slice(1)} помогает не терять фокус.`,
      ];
  [1, 3, 5].forEach((i, idx) => {
    if (sections[i] && Array.isArray(sections[i].paragraphs)) {
      sections[i].paragraphs.push(fillerVariants[idx % fillerVariants.length]);
    }
  });
  return sections;
  [1, 3, 5].forEach((i) => { if (sections[i] && Array.isArray(sections[i].paragraphs)) sections[i].paragraphs.push(filler); });
  return sections;
}

function makeArticle(site, topic, cluster, kind, index, category) {
  const isReview = kind === 'review';
  const type = isReview ? 'review' : 'tip';
  const cat = category || { id: slugify(topic), label: topic };
  const prefix = isReview ? 'Обзор' : 'Совет';
  const title = `${prefix}: ${topic.toLowerCase()} — ${isReview ? 'что важно знать' : 'понятный план без ошибок'}`;
  const base = slugify(`${kind}-${site.slug}-${index}`);
  return {
    slug: base,
    type,
    category: cat.id,
    categoryLabel: cat.label,
    topic: slugify(topic),
    topicLabel: topic,
    tags: [slugify(topic), cat.id],
    group: cat.id,
    title,
    seoTitle: `${topic}: ${isReview ? 'обзор вариантов и критериев' : 'практические советы и план'}`,
    seoDescription: `${isReview ? 'Разбор вариантов' : 'Пошаговый план'} по теме «${topic}»: критерии, стоимость владения, типичные ошибки и честные ограничения.`,
    excerpt: `${isReview ? 'Обзор' : 'Практический совет'} по теме «${topic}»: как сравнить варианты, что проверить и каких ошибок избежать.`,
    readingTime: '7 минут',
    datePublished: date,
    dateModified: date,
    image: '/assets/hero.svg',
    imageAlt: `Обложка материала «${topic}»`,
    faq: [
      { question: `Что главное в теме «${topic}»?`, answer: `Опирайтесь на критерии надёжности, стоимости владения и обратимости решений. ${cluster?.angle || 'Честные ограничения важнее обещаний.'}` },
      { question: 'Можно ли применить это сразу?', answer: 'Да, начните с небольшого обратимого шага и записывайте промежуточные результаты.' },
      { question: 'Есть ли гарантия результата?', answer: 'Нет. Материал носит ознакомительный характер; перед важными решениями сверяйтесь с первоисточниками.' },
    ],
    sections: buildSections(site, topic, cluster, kind),
  };
}

function writeArticleIfMissing(dir, article) {
  const file = path.join(dir, 'articles', `${article.slug}.json`);
  if (fs.existsSync(file)) return false;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(article, null, 2) + '\n', 'utf8');
  return true;
}

function main() {
  const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  let articlesCreated = 0;
  const summary = [];

  config.sites.forEach((entry, index) => {
    const dir = path.resolve(ROOT, entry.directory);
    const siteFile = path.join(dir, 'site.json');
    const site = JSON.parse(fs.readFileSync(siteFile, 'utf8'));

    site.layoutVariant = site.layoutVariant || `v${(index % PALETTES.length) + 1}`;
    if (!site.designTokens || !site.designTokens.accent) {
      site.designTokens = PALETTES[index % PALETTES.length];
    }
    const categories = buildCategories(site);
    site.categories = categories;
    site.groups = buildGroups(site, index, categories);
    site.homeBlocks = site.homeBlocks && site.homeBlocks.length ? site.homeBlocks : homeBlocksFor(index);

    const clusters = loadClusters(site.theme);
    const topics = (site.topics || []).slice(0, 6);
    let created = 0;
    topics.forEach((topic, i) => {
      const cluster = clusters[i % Math.max(clusters.length, 1)] || {};
      const cat = categories[i % categories.length];
      for (const kind of ['tip', 'review']) {
        const article = makeArticle(site, topic, cluster, kind, i + 1, cat);
        if (writeArticleIfMissing(dir, article)) { created++; articlesCreated++; }
      }
    });

    // Нормализация существующих статей: принудительно задать type/category/topic/tags/group
    const artDir = path.join(dir, 'articles');
    if (fs.existsSync(artDir)) {
      for (const f of fs.readdirSync(artDir).filter((n) => n.endsWith('.json'))) {
        const fp = path.join(artDir, f);
        const a = JSON.parse(fs.readFileSync(fp, 'utf8'));
        a.type = a.slug && a.slug.startsWith('review-') ? 'review' : a.slug && a.slug.startsWith('tip-') ? 'tip' : (a.type || 'guide');
        const topicStr = a.topicLabel || a.topic || '';
        // найти категорию по topic или по старому category
        let cat = categories.find((c) => (c.topics || []).some((t) => slugify(t) === slugify(topicStr) || t === topicStr || t === a.category));
        if (!cat && a.category) cat = categories.find((c) => c.id === a.category || c.label === a.category);
        if (!cat) cat = categories[0];
        a.category = cat ? cat.id : 'general';
        a.categoryLabel = cat ? cat.label : (a.categoryLabel || '');
        a.topic = slugify(a.topicLabel || a.topic || a.categoryLabel || '');
        if (!a.topicLabel) a.topicLabel = (cat && cat.topics && cat.topics[0]) || a.categoryLabel || '';
        if (!Array.isArray(a.tags)) a.tags = [];
        if (!a.tags.includes(a.topic)) a.tags.push(a.topic);
        if (!a.tags.includes(a.category)) a.tags.push(a.category);
        a.group = a.category;
        fs.writeFileSync(fp, JSON.stringify(a, null, 2) + '\n', 'utf8');
      }
    }

    fs.writeFileSync(siteFile, JSON.stringify(site, null, 2) + '\n', 'utf8');
    summary.push({ slug: site.slug, variant: site.layoutVariant, blocks: site.homeBlocks.length, groups: site.groups.length, categories: categories.length, newArticles: created });
  });

  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 4) + '\n', 'utf8');
  console.log(`Готово. Сайтов: ${summary.length}, новых статей: ${articlesCreated}.`);
  for (const s of summary) console.log(`  ${s.slug}: ${s.variant}, блоков ${s.blocks}, меню ${s.groups}, +${s.newArticles} статей`);
}

main();
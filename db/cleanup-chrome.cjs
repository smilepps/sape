'use strict';
// Очистка site_chrome.data: убрать BIO-загрязнение и англицизмы,
// восстановить русскоязычный тематический контент.
const fs = require('fs');
const path = require('path');
const pg = require('pg');

const DB_URL = 'postgresql://sape:sape_pg_dev_2026@127.0.0.1:5433/sape';
const TOPIC_DIR = 'C:/ml/sape/components/topic';

// Английские category labels -> русские (для articles.category_label)
const LABEL_EN_RU = {
  'Bioethics': 'Биоэтика',
  'Biotechnology': 'Биотехнологии',
  'Longevity': 'Долголетие',
  'Molecular biology': 'Молекулярная биология',
  'Regeneration': 'Регенерация',
  'Rejuvenation': 'Омоложение',
};

// Русские тексты для тематик, у которых site.json на английском.
const RU_TEXT = {
  stroy: {
    title: 'СтройМатериалы: цемент, кирпич, утеплитель — всё для стройки',
    tagline: 'Разбираем строительные материалы: как выбрать, не переплатить и не ошибиться',
    heroTitle: 'Стройматериалы без путаницы',
    heroText: 'Цемент, кирпич, утеплители, кровля и инструмент — честные обзоры, сравнения и практические советы для стройки и ремонта.',
    heroKicker: 'Гид по стройматериалам',
    heroButton: 'Смотреть обзоры',
    heroImageAlt: 'Строительные материалы на стройплощадке',
    seoTitle: 'Стройматериалы: выбор цемента, кирпича и утеплителя — обзоры и советы',
    seoDescription: 'Как выбрать строительные материалы: цемент, кирпич, утеплитель, кровля. Обзоры, сравнения и практические рекомендации.',
    description: 'Гид по строительным материалам: обзор цемента, кирпича и утеплителя, советы по выбору и расчёту.',
    featureTitle: 'Какой цемент выбрать для фундамента',
    featureText: 'Портландцемент М500 или М400? Разбираем марки, сроки хранения и типичные ошибки при выборе цемента для фундаментных работ.',
    noteTitle: 'Совет эксперта',
    noteText: 'Покупайте материал с запасом 5–10% и всегда проверяйте паспорт качества — это спасёт от перерасхода и переделки.',
    author: { name: 'Сергей Волков', role: 'строительный эксперт', photo: '' },
  },
  hosting: {
    title: 'Облачный хостинг: VPS, серверы, домены и безопасность',
    tagline: 'Как выбрать хостинг, настроить сервер и защитить сайт',
    heroTitle: 'Хостинг и облако понятным языком',
    heroText: 'VPS, выделенные серверы, домены и защита от DDoS — выбираем и настраиваем хостинг под задачи вашего проекта.',
    heroKicker: 'Гид по хостингу',
    heroButton: 'Выбрать хостинг',
    heroImageAlt: 'Серверная стойка с оборудованием',
    seoTitle: 'Хостинг и VPS: как выбрать сервер, домен и защиту — гайд',
    seoDescription: 'Выбор хостинга и VPS, настройка серверов, домены и безопасность сайтов. Практические гайды и обзоры.',
    description: 'Гид по облачному хостингу: выбор VPS, настройка серверов, домены и защита сайтов.',
    featureTitle: 'VPS или shared-хостинг: что выбрать',
    featureText: 'Сравниваем виртуальные серверы и shared-хостинг по цене, производительности и возможностям. Кому что подойдёт.',
    noteTitle: 'Совет эксперта',
    noteText: 'Начните с VPS с почасовой оплатой — так вы протестируете нагрузку и не переплатите за год вперёд.',
    author: { name: 'Алексей Морозов', role: 'системный администратор', photo: '' },
  },
  remont: {
    title: 'Ремонт и отделка: стены, полы, потолки, сантехника',
    tagline: 'Пошаговые руководства по ремонту: от черновых работ до чистовой отделки',
    heroTitle: 'Ремонт без стресса',
    heroText: 'Стены, полы, потолки и сантехника — пошаговые инструкции, расчёты материалов и советы по отделке квартиры.',
    heroKicker: 'Гид по ремонту',
    heroButton: 'Начать ремонт',
    heroImageAlt: 'Отделка стен в квартире',
    seoTitle: 'Ремонт и отделка: как сделать стены, полы и потолок — пошагово',
    seoDescription: 'Пошаговые руководства по ремонту: отделка стен, укладка полов, монтаж потолков и сантехники. Расчёты и советы.',
    description: 'Гид по ремонту и отделке: стены, полы, потолки и сантехника пошагово с расчётами материалов.',
    featureTitle: 'Как выровнять стены без идеального угла',
    featureText: 'Маячковая штукатурка, фанера или гипсокартон? Разбираем способы выравнивания стен и когда каждый уместен.',
    noteTitle: 'Совет эксперта',
    noteText: 'Сначала коммуникации и черновая отделка, потом чистовая — так вы избежите переделок и лишних затрат.',
    author: { name: 'Игорь Савельев', role: 'мастер-отделочник', photo: '' },
  },
  travel: {
    title: 'Путешествия: туры, отели, билеты и отдых',
    tagline: 'Куда поехать: выбираем туры, бронируем отели и планируем маршрут',
    heroTitle: 'Планируйте отдых умнее',
    heroText: 'Направления, маршруты, туры и отели — как выбрать отдых по бюджету и не пожалеть о поездке.',
    heroKicker: 'Гид путешественника',
    heroButton: 'Выбрать тур',
    heroImageAlt: 'Пляж и горы на горизонте',
    seoTitle: 'Путешествия: как выбрать тур, отель и билеты — гид',
    seoDescription: 'Планирование путешествий: выбор туров и отелей, поиск билетов, маршруты и советы для незабываемого отдыха.',
    description: 'Гид по путешествиям: выбор туров и отелей, поиск билетов, маршруты и советы для отдыха.',
    featureTitle: 'Как выбрать тур на двоих',
    featureText: 'Рейтинг отелей, расстояние до пляжа и тип питания — на что смотреть при выборе тура, чтобы отдых удался.',
    noteTitle: 'Совет эксперта',
    noteText: 'Бронируйте тур за 2–3 месяца до вылета и читайте свежие отзывы — так вы поймёте реальный уровень отеля.',
    author: { name: 'Мария Соколова', role: 'тур-эксперт', photo: '' },
  },
  diy: {
    title: 'Мастерская DWSADS: всё своими руками',
    tagline: 'Деревообработка, электроника, рукоделие и идеи для дома',
    heroTitle: 'Создавайте своими руками',
    heroText: 'Деревообработка, электроника, 3D-печать и декор — мастер-классы, чертежи и идеи для тех, кто любит делать всё сам.',
    heroKicker: 'Мастерская идей',
    heroButton: 'Смотреть мастер-классы',
    heroImageAlt: 'Инструменты и поделки на рабочем столе',
    seoTitle: 'Всё своими руками: мастер-классы по дереву, электронике и декору',
    seoDescription: 'Мастер-классы и идеи для дома: деревообработка, электроника, 3D-печать, рукоделие и вторичное использование материалов.',
    description: 'Мастерская идей: мастер-классы по деревообработке, электронике, 3D-печати и декору.',
    featureTitle: 'Деревянная полка за один вечер',
    featureText: 'Простой чертёж, раскрой и сборка полки из доступных материалов — проект для новичков и быстрый результат.',
    noteTitle: 'Совет эксперта',
    noteText: 'Начинайте с простых проектов и обязательно делайте чертёж — так вы избежите ошибок и лишней траты материалов.',
    author: { name: 'Павел Ковалёв', role: 'мастер-самоучка', photo: '' },
  },
};

// Русные категории для diy (site.json на английском, статьи — bio).
const DIY_CATEGORIES = [
  { id: 'woodworking', label: 'Деревообработка' },
  { id: 'electronics', label: 'Электроника' },
  { id: 'crafts', label: 'Рукоделие' },
  { id: 'gardening', label: 'Садоводство' },
  { id: '3d-printing', label: '3D-печать' },
  { id: 'tools', label: 'Инструменты' },
  { id: 'repair', label: 'Ремонт' },
  { id: 'decor', label: 'Декор' },
];

// Текстовые поля, которые нужно заменить.
const TEXT_KEYS = ['title', 'tagline', 'heroTitle', 'heroText', 'heroKicker', 'heroButton',
  'heroImageAlt', 'seoTitle', 'seoDescription', 'description', 'featureTitle', 'featureText',
  'noteTitle', 'noteText', 'author'];

async function main() {
  const client = new pg.Client({ connectionString: DB_URL });
  await client.connect();

  // 1. Исправить английские category labels в статьях.
  for (const [en, ru] of Object.entries(LABEL_EN_RU)) {
    const r = await client.query(
      `UPDATE articles SET category_label=$1 WHERE category_label=$2`, [ru, en]);
    if (r.rowCount) console.log(`articles: "${en}" -> "${ru}" (${r.rowCount})`);
  }

  // 2. Обработать каждый сайт.
  const targets = [
    { id: 1, topic: 'avto', textFrom: 'sitejson' },
    { id: 2, topic: 'bio', textFrom: 'keep' },
    { id: 3, topic: 'bio-localhost', textFrom: 'keep' },
    { id: 4, topic: 'stroy', textFrom: 'ru' },
    { id: 5, topic: 'hosting', textFrom: 'ru' },
    { id: 6, topic: 'diy', textFrom: 'ru', catsFrom: 'diy' },
    { id: 7, topic: 'remont', textFrom: 'ru' },
    { id: 9, topic: 'real-estate', textFrom: 'sitejson' },
    { id: 14, topic: 'travel', textFrom: 'ru' },
  ];

  for (const t of targets) {
    const { rows } = await client.query(`SELECT data FROM site_chrome WHERE site_id=$1`, [t.id]);
    const chrome = rows[0] ? rows[0].data : {};
    const next = { ...chrome };

    // --- Текст ---
    if (t.textFrom === 'ru') {
      const src = RU_TEXT[t.topic];
      for (const k of TEXT_KEYS) if (src[k] !== undefined) next[k] = src[k];
    } else if (t.textFrom === 'sitejson') {
      const p = path.join(TOPIC_DIR, t.topic, 'site.json');
      const sj = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {};
      for (const k of TEXT_KEYS) if (sj[k] !== undefined) next[k] = sj[k];
      else console.log(`  [site ${t.id}] site.json lacks field: ${k}`);
    }
    // textFrom === 'keep' -> не трогаем текст (bio уже на русском)

    // --- Категории / группы / навигация ---
    if (t.catsFrom === 'diy') {
      next.navSections = DIY_CATEGORIES;
      next.groups = DIY_CATEGORIES;
      next.categories = DIY_CATEGORIES;
    } else if (t.topic === 'bio' || t.topic === 'bio-localhost') {
      // пересобрать из статей (чистый русский)
      const cats = await buildCategories(client, t.id);
      next.navSections = cats;
      next.groups = cats;
      next.categories = cats;
    } else {
      // используем чистые русские navSections как источник
      const nav = Array.isArray(chrome.navSections) && chrome.navSections.length
        ? chrome.navSections
        : await buildCategories(client, t.id);
      next.navSections = nav;
      next.groups = nav;
      next.categories = nav;
    }

    await client.query(`UPDATE site_chrome SET data=$1 WHERE site_id=$2`,
      [JSON.stringify(next), t.id]);
    const labels = (next.categories || []).map((c) => c.label).join(', ');
    console.log(`site ${t.id} (${t.topic}): categories = ${labels}`);
  }

  await client.end();
  console.log('DONE');
}

async function buildCategories(client, siteId) {
  const { rows } = await client.query(
    `SELECT a.category AS id,
            COALESCE(NULLIF(tr.category_label,''), a.category_label) AS label,
            count(*)::int AS n
     FROM articles a
     JOIN article_publications p ON p.article_id=a.id
     LEFT JOIN article_translations tr ON tr.article_id=a.id
     WHERE p.site_id=$1 AND a.category<>''
     GROUP BY a.category, COALESCE(NULLIF(tr.category_label,''), a.category_label)
     ORDER BY n DESC`, [siteId]);
  const byId = new Map();
  for (const r of rows) {
    const label = LABEL_EN_RU[r.label] || r.label;
    if (!byId.has(r.id)) byId.set(r.id, { id: r.id, label, n: 0 });
    byId.get(r.id).n += r.n;
  }
  return [...byId.values()].sort((a, b) => b.n - a.n)
    .map(({ id, label }) => ({ id, label }));
}

main().catch((e) => { console.error(e); process.exit(1); });
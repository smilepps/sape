#!/usr/bin/env node
/**
 * generate-sites.js — создаёт 20 сайтов (10 × .ru, 10 × .com) с прибыльными
 * тематиками для монетизации через биржи ссылок.
 * Запуск: node scripts/generate-sites.js
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const sitesDir = path.join(root, 'sites');

const date = new Date().toISOString().slice(0, 10);

function slugify(name) {
  return String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function svgLogo(brand, accent) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="232" height="64" viewBox="0 0 232 64" role="img"><title>${brand}</title><rect width="232" height="64" rx="12" fill="${accent}"/><text x="120" y="40" font-family="Arial,sans-serif" font-size="22" font-weight="700" fill="#111827" text-anchor="middle">${brand}</text></svg>`;
}

function svgFavicon(letter, accent) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" role="img"><title>${letter}</title><circle cx="16" cy="16" r="14" fill="${accent}"/><text x="16" y="22" font-family="Arial,sans-serif" font-size="16" font-weight="700" fill="#ffffff" text-anchor="middle">${letter}</text></svg>`;
}

function svgHero(alt) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="410" viewBox="0 0 900 410" role="img"><title>${alt}</title><rect width="900" height="410" fill="#e5e7eb"/><text x="450" y="205" font-family="Arial,sans-serif" font-size="28" fill="#6b7280" text-anchor="middle">${alt}</text></svg>`;
}

function svgBrandStrip(brand, accent) {
  const safeBrand = String(brand).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 180" role="img" aria-labelledby="title"><title id="title">${safeBrand} — источник, проверка, понятный шаг</title><rect width="1200" height="180" rx="18" fill="#171e22"/><path d="M0 142h1200" stroke="#39444a"/><g fill="none" stroke="${accent}" stroke-width="2" opacity=".7"><path d="M710 90h112l45-45h92l48 48h113"/><path d="M782 145h79l54-43h89l54-50h62" stroke-dasharray="5 7"/></g><g fill="#171e22" stroke="${accent}" stroke-width="2"><circle cx="710" cy="90" r="7"/><circle cx="822" cy="90" r="7"/><circle cx="867" cy="45" r="7"/><circle cx="959" cy="45" r="7"/><circle cx="1007" cy="93" r="9"/><circle cx="1120" cy="93" r="7"/><circle cx="782" cy="145" r="7"/><circle cx="861" cy="145" r="7"/><circle cx="915" cy="102" r="7"/></g><rect x="48" y="48" width="54" height="54" rx="15" fill="${accent}"/><path d="M62 61h26v27H62z" fill="none" stroke="#101914" stroke-width="2.5"/><path d="m66 74 5 5 12-14" fill="none" stroke="#101914" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><text x="126" y="77" fill="#f2f5ef" font-family="Arial,sans-serif" font-size="23" font-weight="700" letter-spacing="2">${safeBrand.toUpperCase()}</text><text x="128" y="105" fill="#9ba99e" font-family="monospace" font-size="11" letter-spacing="3">ИСТОЧНИК → ПРОВЕРКА → ПОНЯТНЫЙ ШАГ</text></svg>`;
}

function articleTemplate(site, i) {
  const topics = site.topics;
  return {
    slug: `intro-${site.slug}`,
    category: topics[0] || 'РУБРИКА',
    title: `Введение: о чём этот журнал`,
    seoTitle: `${site.title} — введение и обзор тем`,
    seoDescription: site.seoDescription,
    excerpt: `Краткое введение в тематику журнала ${site.title}. Разбираем ключевые вопросы, даём практические советы и честные ограничения.`,
    readingTime: '6 минут',
    datePublished: date,
    dateModified: date,
    image: '/assets/hero.svg',
    imageAlt: `Обложка журнала ${site.title}`,
    faq: [
      { question: 'О чём этот журнал?', answer: site.description },
      { question: 'Кто пишет материалы?', answer: `Редактор ${site.author.name} и приглашённые авторы. Каждый текст проверяется перед публикацией.` },
      { question: 'Есть ли на сайте реклама?', answer: 'Рекламные блоки помечены словом «Реклама» и загружаются только после вашего согласия.' }
    ],
    sections: [
      { heading: 'О журнале', paragraphs: [site.description, 'Материалы подобраны под аудиторию, которая ищет практические советы и честные ограничения.'] },
      { heading: 'Рубрики', paragraphs: [topics.slice(0, 3).join(', ') + '.'], list: topics.map((t) => t) },
      { heading: 'Как пользоваться сайтом', paragraphs: ['Открывайте статьи из главной страницы, читайте анонсы и переходите к разделам через навигацию.'] },
      { heading: 'Реклама и партнёрство', paragraphs: ['Платные размещения маркируются согласно требованиям закона о рекламе. Партнёрские ссылки имеют rel="sponsored nofollow".'] },
      { heading: 'Контакты', paragraphs: ['Пишите через форму на странице /contacts. Отвечаем в рабочие дни.'] },
      { heading: 'Политика конфиденциальности', paragraphs: ['Мы не храним лишних персональных данных. Подробнее — на странице /privacy.'] },
      { heading: 'Ограничения', paragraphs: ['Советы носят ознакомительный характер. Перед важными решениями проконсультируйтесь со специалистом.'] }
    ]
  };
}

const variantMap = {
  home: 'v1', technology: 'v2', 'finans-kredit': 'v3', 'yur-pravo': 'v4', 'remont-kvartir': 'v5',
  'avto-blog': 'v6', stomatologiya: 'v7', 'nedvizhimost-gid': 'v8', 'puti-putevki': 'v9',
  'web-hosting': 'v10', 'kripto-invest': 'v11', 'stroy-materialy': 'v12', 'finance-loans': 'v13',
  'attorney-services': 'v14', 'home-repair': 'v15', 'auto-insurance': 'v16', 'dental-care': 'v17',
  'real-estate-rent': 'v18', 'travel-guide': 'v19', 'cloud-hosting': 'v20', 'crypto-trading': 'v21',
  'building-supplies': 'v22',
};
const tokenMap = {
  v1: { bg:'#fbfaf6',paper:'#ffffff',ink:'#2d342a',muted:'#6e6b5f',line:'#e8e3d9',accent:'#b77c51',accentSoft:'#eedecc',display:'"DM Serif Display",Georgia,serif',body:'"DM Sans",Arial,sans-serif',mono:'"DM Mono",monospace',radius:'16px',radiusLg:'30px',shadow:'0 8px 24px rgba(0,0,0,.07)',shadowLg:'0 24px 60px rgba(0,0,0,.10)' },
  v2: { bg:'#f3f4f6',paper:'#ffffff',ink:'#111827',muted:'#6b7280',line:'#e5e7eb',accent:'#2563eb',accentSoft:'#dbeafe',display:'"Manrope",Arial,sans-serif',body:'"DM Sans",Arial,sans-serif',mono:'"DM Mono",monospace',radius:'12px',radiusLg:'24px',shadow:'0 8px 24px rgba(0,0,0,.07)',shadowLg:'0 24px 60px rgba(0,0,0,.10)' },
  v3: { bg:'#f8fafc',paper:'#ffffff',ink:'#0f172a',muted:'#64748b',line:'#e2e8f0',accent:'#1e40af',accentSoft:'#dbeafe',display:'"Manrope",Arial,sans-serif',body:'"DM Sans",Arial,sans-serif',mono:'"DM Mono",monospace',radius:'10px',radiusLg:'20px',shadow:'0 8px 24px rgba(0,0,0,.07)',shadowLg:'0 24px 60px rgba(0,0,0,.10)' },
  v4: { bg:'#f5f3ee',paper:'#ffffff',ink:'#1a1a1a',muted:'#6b7280',line:'#dcd7ca',accent:'#84562c',accentSoft:'#efe4d4',display:'"DM Serif Display",Georgia,serif',body:'"DM Sans",Arial,sans-serif',mono:'"DM Mono",monospace',radius:'8px',radiusLg:'18px',shadow:'0 8px 24px rgba(0,0,0,.07)',shadowLg:'0 24px 60px rgba(0,0,0,.10)' },
  v5: { bg:'#fdf7f1',paper:'#ffffff',ink:'#45342e',muted:'#8a6d5b',line:'#eaddd3',accent:'#c2410c',accentSoft:'#f3d9c2',display:'"Manrope",Arial,sans-serif',body:'"DM Sans",Arial,sans-serif',mono:'"DM Mono",monospace',radius:'14px',radiusLg:'28px',shadow:'0 8px 24px rgba(0,0,0,.07)',shadowLg:'0 24px 60px rgba(0,0,0,.10)' },
  v6: { bg:'#fbfbfb',paper:'#ffffff',ink:'#111827',muted:'#6b7280',line:'#e5e7eb',accent:'#dc2626',accentSoft:'#fee2e2',display:'"Manrope",Arial,sans-serif',body:'"DM Sans",Arial,sans-serif',mono:'"DM Mono",monospace',radius:'12px',radiusLg:'24px',shadow:'0 8px 24px rgba(0,0,0,.07)',shadowLg:'0 24px 60px rgba(0,0,0,.10)' },
  v7: { bg:'#f0fdf4',paper:'#ffffff',ink:'#14532d',muted:'#4d7c4f',line:'#bbf7d0',accent:'#15803d',accentSoft:'#dcfce7',display:'"Manrope",Arial,sans-serif',body:'"DM Sans",Arial,sans-serif',mono:'"DM Mono",monospace',radius:'12px',radiusLg:'24px',shadow:'0 8px 24px rgba(0,0,0,.07)',shadowLg:'0 24px 60px rgba(0,0,0,.10)' },
  v8: { bg:'#fdf7f2',paper:'#ffffff',ink:'#45342e',muted:'#8a6d5b',line:'#eaddd3',accent:'#c2410c',accentSoft:'#f3d9c2',display:'"Manrope",Arial,sans-serif',body:'"DM Sans",Arial,sans-serif',mono:'"DM Mono",monospace',radius:'14px',radiusLg:'28px',shadow:'0 8px 24px rgba(0,0,0,.07)',shadowLg:'0 24px 60px rgba(0,0,0,.10)' },
  v9: { bg:'#fff7ed',paper:'#ffffff',ink:'#7c2d12',muted:'#9a3412',line:'#fed7aa',accent:'#ea580c',accentSoft:'#ffedd5',display:'"DM Serif Display",Georgia,serif',body:'"DM Sans",Arial,sans-serif',mono:'"DM Mono",monospace',radius:'16px',radiusLg:'32px',shadow:'0 8px 24px rgba(0,0,0,.07)',shadowLg:'0 24px 60px rgba(0,0,0,.10)' },
  v10: { bg:'#f1f5f9',paper:'#ffffff',ink:'#0f172a',muted:'#64748b',line:'#e2e8f0',accent:'#0ea5e9',accentSoft:'#cffafe',display:'"Manrope",Arial,sans-serif',body:'"DM Sans",Arial,sans-serif',mono:'"DM Mono",monospace',radius:'10px',radiusLg:'20px',shadow:'0 8px 24px rgba(0,0,0,.07)',shadowLg:'0 24px 60px rgba(0,0,0,.10)' },
  v11: { bg:'#0b1020',paper:'#111827',ink:'#e2e8f0',muted:'#94a3b8',line:'#334155',accent:'#22d3ee',accentSoft:'#064e3b',display:'"DM Mono",monospace',body:'"DM Sans",Arial,sans-serif',mono:'"DM Mono",monospace',radius:'10px',radiusLg:'20px',shadow:'0 8px 24px rgba(0,0,0,.2)',shadowLg:'0 24px 60px rgba(0,0,0,.35)' },
  v12: { bg:'#fffbeb',paper:'#ffffff',ink:'#78350f',muted:'#92400e',line:'#fcd34d',accent:'#b45309',accentSoft:'#fef3c7',display:'"Manrope",Arial,sans-serif',body:'"DM Sans",Arial,sans-serif',mono:'"DM Mono",monospace',radius:'10px',radiusLg:'20px',shadow:'0 8px 24px rgba(0,0,0,.07)',shadowLg:'0 24px 60px rgba(0,0,0,.10)' },
  v13: { bg:'#fbfaf6',paper:'#ffffff',ink:'#2d342a',muted:'#6e6b5f',line:'#e8e3d9',accent:'#b77c51',accentSoft:'#eedecc',display:'"DM Serif Display",Georgia,serif',body:'"DM Sans",Arial,sans-serif',mono:'"DM Mono",monospace',radius:'16px',radiusLg:'30px',shadow:'0 8px 24px rgba(0,0,0,.07)',shadowLg:'0 24px 60px rgba(0,0,0,.10)' },
  v14: { bg:'#f3f4f6',paper:'#ffffff',ink:'#111827',muted:'#6b7280',line:'#e5e7eb',accent:'#2563eb',accentSoft:'#dbeafe',display:'"Manrope",Arial,sans-serif',body:'"DM Sans",Arial,sans-serif',mono:'"DM Mono",monospace',radius:'12px',radiusLg:'24px',shadow:'0 8px 24px rgba(0,0,0,.07)',shadowLg:'0 24px 60px rgba(0,0,0,.10)' },
  v15: { bg:'#f8fafc',paper:'#ffffff',ink:'#0f172a',muted:'#64748b',line:'#e2e8f0',accent:'#1e40af',accentSoft:'#dbeafe',display:'"Manrope",Arial,sans-serif',body:'"DM Sans",Arial,sans-serif',mono:'"DM Mono",monospace',radius:'10px',radiusLg:'20px',shadow:'0 8px 24px rgba(0,0,0,.07)',shadowLg:'0 24px 60px rgba(0,0,0,.10)' },
  v16: { bg:'#f5f3ee',paper:'#ffffff',ink:'#1a1a1a',muted:'#6b7280',line:'#dcd7ca',accent:'#84562c',accentSoft:'#efe4d4',display:'"DM Serif Display",Georgia,serif',body:'"DM Sans",Arial,sans-serif',mono:'"DM Mono",monospace',radius:'8px',radiusLg:'18px',shadow:'0 8px 24px rgba(0,0,0,.07)',shadowLg:'0 24px 60px rgba(0,0,0,.10)' },
  v17: { bg:'#fdf7f1',paper:'#ffffff',ink:'#45342e',muted:'#8a6d5b',line:'#eaddd3',accent:'#c2410c',accentSoft:'#f3d9c2',display:'"Manrope",Arial,sans-serif',body:'"DM Sans",Arial,sans-serif',mono:'"DM Mono",monospace',radius:'14px',radiusLg:'28px',shadow:'0 8px 24px rgba(0,0,0,.07)',shadowLg:'0 24px 60px rgba(0,0,0,.10)' },
  v18: { bg:'#fbfbfb',paper:'#ffffff',ink:'#111827',muted:'#6b7280',line:'#e5e7eb',accent:'#dc2626',accentSoft:'#fee2e2',display:'"Manrope",Arial,sans-serif',body:'"DM Sans",Arial,sans-serif',mono:'"DM Mono",monospace',radius:'12px',radiusLg:'24px',shadow:'0 8px 24px rgba(0,0,0,.07)',shadowLg:'0 24px 60px rgba(0,0,0,.10)' },
  v19: { bg:'#f0fdf4',paper:'#ffffff',ink:'#14532d',muted:'#4d7c4f',line:'#bbf7d0',accent:'#15803d',accentSoft:'#dcfce7',display:'"Manrope",Arial,sans-serif',body:'"DM Sans",Arial,sans-serif',mono:'"DM Mono",monospace',radius:'12px',radiusLg:'24px',shadow:'0 8px 24px rgba(0,0,0,.07)',shadowLg:'0 24px 60px rgba(0,0,0,.10)' },
  v20: { bg:'#fdf7f2',paper:'#ffffff',ink:'#45342e',muted:'#8a6d5b',line:'#eaddd3',accent:'#c2410c',accentSoft:'#f3d9c2',display:'"Manrope",Arial,sans-serif',body:'"DM Sans",Arial,sans-serif',mono:'"DM Mono",monospace',radius:'14px',radiusLg:'28px',shadow:'0 8px 24px rgba(0,0,0,.07)',shadowLg:'0 24px 60px rgba(0,0,0,.10)' },
  v21: { bg:'#fff7ed',paper:'#ffffff',ink:'#7c2d12',muted:'#9a3412',line:'#fed7aa',accent:'#ea580c',accentSoft:'#ffedd5',display:'"DM Serif Display",Georgia,serif',body:'"DM Sans",Arial,sans-serif',mono:'"DM Mono",monospace',radius:'16px',radiusLg:'32px',shadow:'0 8px 24px rgba(0,0,0,.07)',shadowLg:'0 24px 60px rgba(0,0,0,.10)' },
  v22: { bg:'#f1f5f9',paper:'#ffffff',ink:'#0f172a',muted:'#64748b',line:'#e2e8f0',accent:'#0ea5e9',accentSoft:'#cffafe',display:'"Manrope",Arial,sans-serif',body:'"DM Sans",Arial,sans-serif',mono:'"DM Mono",monospace',radius:'10px',radiusLg:'20px',shadow:'0 8px 24px rgba(0,0,0,.07)',shadowLg:'0 24px 60px rgba(0,0,0,.10)' },
};

function getVariant(slug, index) {
  return variantMap[slug] || `v${((index % 22) + 1)}`;
}

const sites = [
  { host: 'finans-kredit.ru', directory: 'sites/finans-kredit', slug: 'finans-kredit', theme: 'home',
    title: 'Финансы и кредиты: взять займ выгодно', brand: 'ФИНАНСЫ КРЕДИТ',
    tagline: 'Честные обзоры кредитов, вкладов и ипотеки без скрытых платежей',
    description: 'Журнал о личных финансах: как выбрать кредит, вклад или ипотеку, избежать переплаты и не попасть на мошенников.',
    seoTitle: 'Финансы и кредиты: обзор условий банков и МФО',
    seoDescription: 'Сравниваем кредиты, вклады и ипотеку: реальные ставки, скрытые комиссии, советы заёмщикам.',
    topics: ['Кредиты', 'Вклады', 'Ипотека', 'Кредитные карты'],
    author: 'Евгений Соколов, финансовый журналист', accent: '#1f6feb', letter: 'Ф',
    accentColor: '#1f6feb',
  },
  { host: 'yur-pravo.ru', directory: 'sites/yur-pravo', slug: 'yur-pravo', theme: 'home',
    title: 'Юридическая помощь: права, законы, налоги', brand: 'ЮР ПРАВО',
    tagline: 'Практические советы юриста по гражданским и трудовым спорам',
    description: 'Юридический журнал: защита прав потребителей, трудовые споры, налоги, оформление документов и судебная практика.',
    seoTitle: 'Юридическая помощь онлайн: права, законы и налоги',
    seoDescription: 'Советы юриста по гражданскому праву, трудовым спорам и налогам. Разборы судебной практики и шаблоны документов.',
    topics: ['Гражданское право', 'Трудовые споры', 'Налоги', 'Защита потребителей'],
    author: 'Мария Орлова, юрист', accent: '#0b5ed6', letter: 'Ю',
    accentColor: '#0b5ed6',
  },
  { host: 'remont-kvartir.ru', directory: 'sites/remont-kvartir', slug: 'remont-kvartir', theme: 'home',
    title: 'Ремонт квартиры без ошибок: материалы и технологии', brand: 'РЕМОНТ КВАРТИР',
    tagline: 'Пошаговые инструкции по ремонту: отделка, сантехника, электрика',
    description: 'Журнал о ремонте квартир: выбор материалов, технологии отделки, сантехника и электрика своими руками с честными ограничениями.',
    seoTitle: 'Ремонт квартиры: инструкции, материалы и технологии',
    seoDescription: 'Как отремонтировать квартиру без ошибок: отделка, сантехника, электрика, подбор материалов и расчёт бюджета.',
    topics: ['Отделка', 'Сантехника', 'Электрика', 'Материалы'],
    author: 'Алексей Петров, прораб', accent: '#0ea5e9', letter: 'Р',
    accentColor: '#0ea5e9',
  },
  { host: 'avto-blog.ru', directory: 'sites/avto-blog', slug: 'avto-blog', theme: 'home',
    title: 'Автоблог: выбор машины, обслуживание, страхование', brand: 'АВТО БЛОГ',
    tagline: 'Честные обзоры авто, расходы на обслуживание и выбор страховки',
    description: 'Авто журнал: как выбрать машину, сколько стоит обслуживание, как оформить страховку и не переплатить при покупке.',
    seoTitle: 'Автоблог: выбор авто, обслуживание и страхование',
    seoDescription: 'Обзоры машин, расходы на обслуживание, выбор автостраховки и советы покупателям б/у и новых авто.',
    topics: ['Выбор авто', 'Обслуживание', 'Страхование', 'Запчасти'],
    author: 'Дмитрий Кузнецов, автоэксперт', accent: '#1d4ed8', letter: 'А',
    accentColor: '#1d4ed8',
  },
  { host: 'stomatologiya.ru', directory: 'sites/stomatologiya', slug: 'stomatologiya', theme: 'home',
    title: 'Стоматология: лечение зубов, имплантация, гигиена', brand: 'СТОМАТОЛОГИЯ',
    tagline: 'Здоровые зубы: лечение, импланты, отбеливание и уход',
    description: 'Стоматологический журнал: лечение зубов, имплантация, отбеливание, гигиена полости рта и стоматология для детей.',
    seoTitle: 'Стоматология: лечение зубов и имплантация',
    seoDescription: 'Как вылечить зубы, поставить имплант, отбеливание и гигиена полости рта. Советы стоматологов и цены на услуги.',
    topics: ['Лечение зубов', 'Имплантация', 'Отбеливание', 'Детская стоматология'],
    author: 'Елена Васильева, стоматолог', accent: '#059669', letter: 'С',
    accentColor: '#059669',
  },
  { host: 'nedvizhimost-gid.ru', directory: 'sites/nedvizhimost-gid', slug: 'nedvizhimost-gid', theme: 'home',
    title: 'Недвижимость: аренда, покупка, ипотека, сдача', brand: 'НЕДВИЖИМОСТЬ ГИД',
    tagline: 'Рынок недвижимости: как сдать, купить или оформить ипотеку',
    description: 'Журнал о недвижимости: аренда и сдача жилья, покупка квартиры, ипотека, оформление сделок и налоги с дохода от аренды.',
    seoTitle: 'Недвижимость: аренда, покупка и ипотека',
    seoDescription: 'Аренда и покупка недвижимости, ипотека, оформление сделок, налоги с аренды и советы риелторов.',
    topics: ['Аренда', 'Покупка', 'Ипотека', 'Сдача жилья'],
    author: 'Сергей Николаев, риэлтор', accent: '#0891b2', letter: 'Н',
    accentColor: '#0891b2',
  },
  { host: 'puti-putevki.ru', directory: 'sites/puti-putevki', slug: 'puti-putevki', theme: 'home',
    title: 'Путеводитель: туры, отели, билеты, отдых', brand: 'ПУТИ ПУТЕВКИ',
    tagline: 'Где отдохнуть: выбор туров, отелей и билетов без переплат',
    description: 'Туристический журнал: подбор туров, отели, авиабилеты, экскурсии и советы по отдыху в России и за рубежом.',
    seoTitle: 'Путеводитель: туры, отели и авиабилеты',
    seoDescription: 'Подбор туров, отелей и билетов, советы по отдыху и выбору направления без переплат.',
    topics: ['Туры', 'Отели', 'Билеты', 'Экскурсии'],
    author: 'Ольга Фёдорова, эксперт по туризму', accent: '#0d9488', letter: 'П',
    accentColor: '#0d9488',
  },
  { host: 'web-hosting.ru', directory: 'sites/web-hosting', slug: 'web-hosting', theme: 'technology',
    title: 'Веб-хостинг и серверы: выбор, настройка, безопасность', brand: 'ВЕБ ХОСТИНГ',
    tagline: 'Как выбрать хостинг, настроить сервер и защитить сайт',
    description: 'IT журнал о веб-хостинге, VPS, серверах и безопасности сайтов: выбор тарифа, настройка и защита от угроз.',
    seoTitle: 'Веб-хостинг и серверы: выбор и настройка',
    seoDescription: 'Как выбрать хостинг, настроить VPS и сервер, подключить домен и обеспечить безопасность сайта.',
    topics: ['Хостинг', 'VPS', 'Домены', 'Безопасность'],
    author: 'Игорь Морозов, системный администратор', accent: '#2563eb', letter: 'В',
    accentColor: '#2563eb',
  },
  { host: 'kripto-invest.ru', directory: 'sites/kripto-invest', slug: 'kripto-invest', theme: 'technology',
    title: 'Криптовалюты и инвестиции: биткоин, трейдинг, портфель', brand: 'КРИПТО ИНВЕСТ',
    tagline: 'Биткоин, альткоины и инвестиции: разбор без обещаний золотых гор',
    description: 'Журнал о криптовалютах и инвестициях: биткоин, трейдинг, инвестиционный портфель, кошельки и честные риски.',
    seoTitle: 'Криптовалюты и инвестиции: биткоин и трейдинг',
    seoDescription: 'Криптовалюты, биткоин, трейдинг и инвестиционный портфель: обзор рисков и инструментов без обещаний быстрой прибыли.',
    topics: ['Биткоин', 'Трейдинг', 'Инвестиции', 'Кошельки'],
    author: 'Артём Васильев, криптоаналитик', accent: '#f59e0b', letter: 'К',
    accentColor: '#f59e0b',
  },
  { host: 'stroy-materialy.ru', directory: 'sites/stroy-materialy', slug: 'stroy-materialy', theme: 'home',
    title: 'Строительные материалы: цены, характеристики, применение', brand: 'СТРОЙ МАТЕРИАЛЫ',
    tagline: 'Выбор цемента, кирпича, утеплителя и кровли для строительства',
    description: 'Журнал о строительных материалах: цемент, кирпич, утеплитель, кровля — цены, характеристики и область применения.',
    seoTitle: 'Строительные материалы: цены и характеристики',
    seoDescription: 'Сравнение строительных материалов: цемент, кирпич, утеплитель и кровля — цены, свойства и применение.',
    topics: ['Цемент', 'Кирпич', 'Утеплитель', 'Кровля'],
    author: 'Николай Воробьёв, технолог строительства', accent: '#b45309', letter: 'С',
    accentColor: '#b45309',
  },
  // --- .com (10) ---
  { host: 'finance-loans.com', directory: 'sites/finance-loans', slug: 'finance-loans', theme: 'home',
    title: 'Finance & Loans: credit, loans, personal finance guide', brand: 'FINANCE LOANS',
    tagline: 'Honest reviews of loans, credit cards and mortgages without hidden fees',
    description: 'A personal finance journal: how to choose a loan, deposit or mortgage, avoid overpayment and not fall for scams.',
    seoTitle: 'Finance and loans: bank and lender terms review',
    seoDescription: 'We compare loans, deposits and mortgages: real rates, hidden fees, borrower tips.',
    topics: ['Personal Loans', 'Credit Cards', 'Mortgages', 'Savings'],
    author: 'James Carter, financial editor', accent: '#1f6feb', letter: 'F',
    accentColor: '#1f6feb',
  },
  { host: 'attorney-services.com', directory: 'sites/attorney-services', slug: 'attorney-services', theme: 'home',
    title: 'Attorney Services: legal help, contracts, rights protection', brand: 'ATTORNEY SERVICES',
    tagline: 'Practical lawyer advice for civil and labour disputes',
    description: 'A legal journal: consumer rights protection, labour disputes, taxes, document drafting and case law reviews.',
    seoTitle: 'Attorney services: legal help, laws and taxes',
    seoDescription: 'Lawyer advice on civil law, labour disputes and taxes. Case law reviews and document templates.',
    topics: ['Family Law', 'Business Law', 'Contracts', 'Consumer Rights'],
    author: 'Sarah Mitchell, attorney', accent: '#0b5ed6', letter: 'A',
    accentColor: '#0b5ed6',
  },
  { host: 'home-repair.com', directory: 'sites/home-repair', slug: 'home-repair', theme: 'home',
    title: 'Home Repair: renovation, materials, DIY guides', brand: 'HOME REPAIR',
    tagline: 'Step-by-step renovation guides: finishing, plumbing, electrical',
    description: 'A home repair journal: material selection, finishing technologies, plumbing and electrical work with honest limitations.',
    seoTitle: 'Home repair: guides, materials and technologies',
    seoDescription: 'How to renovate an apartment without mistakes: finishing, plumbing, electrical, material selection and budget calculation.',
    topics: ['Plumbing', 'Electrical', 'Painting', 'Flooring'],
    author: 'Michael Torres, contractor', accent: '#0ea5e9', letter: 'H',
    accentColor: '#0ea5e9',
  },
  { host: 'auto-insurance.com', directory: 'sites/auto-insurance', slug: 'auto-insurance', theme: 'home',
    title: 'Auto Insurance: compare policies, claims, car coverage', brand: 'AUTO INSURANCE',
    tagline: 'Honest car reviews, maintenance costs and insurance choice',
    description: 'A car journal: how to choose a car, maintenance costs, how to arrange insurance and not overpay when buying.',
    seoTitle: 'Auto insurance: policies, claims and car coverage',
    seoDescription: 'Car reviews, maintenance costs, auto insurance choice and advice for used and new car buyers.',
    topics: ['Liability', 'Collision', 'Comprehensive', 'Claims'],
    author: 'Robert Chen, insurance advisor', accent: '#1d4ed8', letter: 'A',
    accentColor: '#1d4ed8',
  },
  { host: 'dental-care.com', directory: 'sites/dental-care', slug: 'dental-care', theme: 'home',
    title: 'Dental Care: teeth whitening, implants, oral hygiene', brand: 'DENTAL CARE',
    tagline: 'Healthy teeth: treatment, implants, whitening and care',
    description: 'A dental journal: tooth treatment, implantation, whitening, oral hygiene and pediatric dentistry.',
    seoTitle: 'Dental care: tooth treatment and implantation',
    seoDescription: 'How to treat teeth, get an implant, whitening and oral hygiene. Dentist tips and service prices.',
    topics: ['Whitening', 'Implants', 'Cleaning', 'Orthodontics'],
    author: 'Dr. Lisa Wong, dentist', accent: '#059669', letter: 'D',
    accentColor: '#059669',
  },
  { host: 'real-estate-rent.com', directory: 'sites/real-estate-rent', slug: 'real-estate-rent', theme: 'home',
    title: 'Real Estate Rent: apartments, houses, leasing, mortgage', brand: 'REAL ESTATE RENT',
    tagline: 'Real estate market: how to rent, buy or get a mortgage',
    description: 'A real estate journal: apartment rental and leasing, buying an apartment, mortgage, deal formalization and rental income taxes.',
    seoTitle: 'Real estate: rent, buying and mortgage',
    seoDescription: 'Apartment rental and buying, mortgage, deal formalization, rental income taxes and realtor tips.',
    topics: ['Apartments', 'Houses', 'Leasing', 'Mortgage'],
    author: 'David Thompson, realtor', accent: '#0891b2', letter: 'R',
    accentColor: '#0891b2',
  },
  { host: 'travel-guide.com', directory: 'sites/travel-guide', slug: 'travel-guide', theme: 'home',
    title: 'Travel Guide: tours, hotels, flights, vacations', brand: 'TRAVEL GUIDE',
    tagline: 'Where to rest: choosing tours, hotels and flights without overpaying',
    description: 'A travel journal: tour selection, hotels, flights, excursions and vacation tips in Russia and abroad.',
    seoTitle: 'Travel guide: tours, hotels and flights',
    seoDescription: 'Tour, hotel and flight selection, vacation tips and destination choice without overpaying.',
    topics: ['Tours', 'Hotels', 'Flights', 'Vacation Packages'],
    author: 'Emma Clarke, travel writer', accent: '#0d9488', letter: 'T',
    accentColor: '#0d9488',
  },
  { host: 'cloud-hosting.com', directory: 'sites/cloud-hosting', slug: 'cloud-hosting', theme: 'technology',
    title: 'Cloud Hosting: VPS, servers, domains, web security', brand: 'CLOUD HOSTING',
    tagline: 'How to choose hosting, set up a server and protect a website',
    description: 'An IT journal about web hosting, VPS, servers and website security: tariff choice, setup and threat protection.',
    seoTitle: 'Cloud hosting: VPS and server setup',
    seoDescription: 'How to choose hosting, set up a VPS and server, connect a domain and secure a website.',
    topics: ['VPS', 'Dedicated Servers', 'Domains', 'SSL'],
    author: 'Mark Spencer, sysadmin', accent: '#2563eb', letter: 'C',
    accentColor: '#2563eb',
  },
  { host: 'crypto-trading.com', directory: 'sites/crypto-trading', slug: 'crypto-trading', theme: 'technology',
    title: 'Crypto Trading: bitcoin, altcoins, portfolio, exchange', brand: 'CRYPTO TRADING',
    tagline: 'Bitcoin, altcoins and investing: analysis without promises of quick riches',
    description: 'A journal about cryptocurrencies and investing: bitcoin, trading, investment portfolio, wallets and honest risks.',
    seoTitle: 'Crypto trading: bitcoin and investing',
    seoDescription: 'Cryptocurrencies, bitcoin, trading and investment portfolio: risk and tool review without promises of quick riches.',
    topics: ['Bitcoin', 'Altcoins', 'Trading', 'Wallets'],
    author: 'Alex Rivera, crypto analyst', accent: '#f59e0b', letter: 'C',
    accentColor: '#f59e0b',
  },
  { host: 'building-supplies.com', directory: 'sites/building-supplies', slug: 'building-supplies', theme: 'home',
    title: 'Building Supplies: cement, lumber, roofing, insulation', brand: 'BUILDING SUPPLIES',
    tagline: 'Choosing cement, brick, insulation and roofing for construction',
    description: 'A journal about building materials: cement, brick, insulation, roofing — prices, characteristics and applications.',
    seoTitle: 'Building supplies: prices and characteristics',
    seoDescription: 'Building materials comparison: cement, brick, insulation and roofing — prices, properties and applications.',
    topics: ['Cement', 'Lumber', 'Roofing', 'Insulation'],
    author: 'Steve Wilson, construction technologist', accent: '#b45309', letter: 'B',
    accentColor: '#b45309',
  },
];

const advertisingBase = {
  enabled: false,
  publisherApproved: false,
  cmpConfigured: false,
  privacyReviewed: false,
  adsense: { enabled: false, publisherId: '' },
  rsya: { enabled: false, siteId: '' },
  direct: { enabled: false },
  googleAdManager: { enabled: false, networkCode: '' },
  vk: { enabled: false, pixelId: '' },
  adsTxtEntries: [],
  slots: {
    'home-after-feature': { enabled: false, provider: '', id: '', label: 'Рекламное место после редакционного блока', size: 'responsive' },
    'article-top': { enabled: false, provider: '', id: '', label: 'Рекламное место перед статьёй', size: 'responsive' },
    'article-middle': { enabled: false, provider: '', id: '', label: 'Рекламное место между разделами', size: 'responsive' },
    'article-bottom': { enabled: false, provider: '', id: '', label: 'Рекламное место после статьи', size: 'responsive' }
  }
};

let created = 0;
for (const s of sites) {
  const dir = path.join(sitesDir, s.directory.split('/')[1]);
  fs.mkdirSync(path.join(dir, 'assets'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'articles'), { recursive: true });

  const article = articleTemplate(s, created);

  const site = {
    domain: s.host,
    canonicalUrl: `https://${s.host}`,
    seo: { previewRobots: 'noindex,nofollow', productionRobots: 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1', structuredData: true },
    contentSettings: { minimumSections: 7, minimumWords: 550, requireHumanReview: true, refreshAfterDays: 120 },
    author: { name: s.author, role: s.author.split(', ')[1] || 'редактор журнала', photo: '' },
    slug: s.slug,
    theme: s.theme,
    title: s.title,
    brand: s.brand,
    tagline: s.tagline,
    description: s.description,
    seoTitle: s.seoTitle,
    seoDescription: s.seoDescription,
    logo: '/assets/logo.svg',
    heroImage: '/assets/hero.svg',
    heroImageAlt: `Обложка журнала ${s.title}`,
    heroKicker: s.tagline,
    heroTitle: s.title,
    heroText: s.description,
    heroButton: 'Читать материалы',
    stats: [{ value: '01', label: s.tagline.split('.')[0] }],
    topics: s.topics,
    layoutVariant: getVariant(s.slug, created),
    designTokens: tokenMap[getVariant(s.slug, created)],
    featureTitle: 'Редакционный принцип',
    featureText: 'Мы пишем практически, показываем реальные ограничения и не обещаем чудес.',
    noteTitle: 'Правило редакции',
    noteText: 'Советы носят ознакомительный характер. Перед важными решениями проконсультируйтесь со специалистом.',
    articles: [],
    advertising: JSON.parse(JSON.stringify(advertisingBase))
  };

  fs.writeFileSync(path.join(dir, 'site.json'), JSON.stringify(site, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(dir, 'assets', 'logo.svg'), svgLogo(s.brand, s.accentColor), 'utf8');
  fs.writeFileSync(path.join(dir, 'assets', 'favicon.svg'), svgFavicon(s.letter, s.accentColor), 'utf8');
  fs.writeFileSync(path.join(dir, 'assets', 'hero.svg'), svgHero(s.title), 'utf8');
  if (s.theme === 'technology') {
    fs.writeFileSync(path.join(dir, 'assets', 'editorial-brand-strip.svg'), svgBrandStrip(s.brand, s.accentColor), 'utf8');
  }
  fs.writeFileSync(path.join(dir, 'articles', `intro-${s.slug}.json`), JSON.stringify(article, null, 2) + '\n', 'utf8');
  created++;
}

// Обновить config.json: добавить все новые сайты в массив sites
const configPath = path.join(root, 'config.json');
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const existingHosts = new Set(config.sites.map((e) => e.host));
for (const s of sites) {
  if (!existingHosts.has(s.host)) {
    config.sites.push({ host: s.host, directory: s.directory });
  }
}
fs.writeFileSync(configPath, JSON.stringify(config, null, 4) + '\n', 'utf8');

console.log(`Создано сайтов: ${created}. Всего в config.json: ${config.sites.length}.`);

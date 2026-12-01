'use strict';

const { domainToASCII } = require('node:url');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

const common = require('./lib/common');
const { loadEnv, sapeStatus } = common;
const seo = require('./lib/seo');
const sapeClient = require('./lib/sape-custom');
loadEnv();

const root = __dirname;
const config = JSON.parse(fs.readFileSync(path.join(root, 'config.json'), 'utf8'));
const MIME_TYPES = { '.svg': 'image/svg+xml; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8' };
const SITE_EXTRA_CSS = fs.existsSync(path.join(root, 'styles', 'extra.css')) ? fs.readFileSync(path.join(root, 'styles', 'extra.css'), 'utf8') : '';

function normalizeHost(value) { const host = String(value || '').split(',')[0].trim().toLowerCase().replace(/:\d+$/, '').replace(/\.$/, ''); return domainToASCII(host) || host; }

const STATS_FILE = path.join(root, 'data', 'article-stats.json');
function loadStats() { try { return JSON.parse(fs.readFileSync(STATS_FILE, 'utf8')); } catch { return {}; } }
function saveStats(stats) { try { fs.writeFileSync(STATS_FILE, JSON.stringify(stats, null, 2), 'utf8'); } catch {} }
function siteKey(site) { return site.slug || site.host || site.directory; }
function baseSlug(slug) { return String(slug || '').replace(/-(en|zh|fr|de|ja|pt|es|ur|hi)$/i, ''); }
function getStat(stats, site, slug) {
  const key = siteKey(site);
  const bs = baseSlug(slug);
  stats[key] = stats[key] || {};
  stats[key][bs] = stats[key][bs] || { likes: 0, dislikes: 0, views: 0 };
  return stats[key][bs];
}
function recordView(site, slug) {
  const stats = loadStats();
  const st = getStat(stats, site, slug);
  st.views += 1;
  saveStats(stats);
}
function reactArticle(site, slug, type) {
  const stats = loadStats();
  const st = getStat(stats, site, slug);
  if (type === 'like') st.likes += 1;
  if (type === 'dislike') st.dislikes += 1;
  saveStats(stats);
  return st;
}
function topArticles(site, metric, limit) {
  const stats = loadStats();
  const st = stats[siteKey(site)] || {};
  return (site.publishedArticles || []).map(function (a) {
    const bs = baseSlug(a.slug);
    return { article: a, stat: st[bs] || { likes: 0, dislikes: 0, views: 0 } };
  }).sort(function (x, y) { return (y.stat[metric] || 0) - (x.stat[metric] || 0); })
    .slice(0, limit || 5)
    .filter(function (x) { return (x.stat[metric] || 0) > 0; });
}
function loadSites() {
  return config.sites.map((entry) => {
    const directory = path.resolve(root, entry.directory);
    const site = JSON.parse(fs.readFileSync(path.join(directory, 'site.json'), 'utf8'));
    const defaults = config.siteDefaults || {};
    site.seo = { ...(defaults.seo || {}), ...(site.seo || {}) };
    site.imageSettings = { ...(defaults.images || {}), ...(site.imageSettings || {}) };
    site.contentSettings = { ...(defaults.content || {}), ...(site.contentSettings || {}) };
    site.sape = { ...(defaults.sape || {}), ...(site.sape || {}) };
    const articleFolder = path.join(directory, 'articles');
    const generatedArticles = [];
    if (fs.existsSync(articleFolder)) {
      for (const filename of fs.readdirSync(articleFolder).filter((name) => name.endsWith('.json')).sort()) {
        const articlePath = path.join(articleFolder, filename);
        const article = JSON.parse(fs.readFileSync(articlePath, 'utf8'));
        generatedArticles.push({ ...article, datePublished: article.datePublished || fs.statSync(articlePath).birthtime.toISOString().slice(0, 10), _generatedArticle: true });
      }
      const known = new Set((site.articles || []).map((article) => article.slug));
      for (const article of generatedArticles) { if (!article.slug || known.has(article.slug)) throw new Error(`Duplicate or missing article slug in ${entry.directory}/articles`); known.add(article.slug); }
      site.articles = [...(site.articles || []), ...generatedArticles];
    }
    site.publishedArticles = generatedArticles;
    site.articles = (site.articles || []).slice().sort((a, b) => String(b.dateModified || b.datePublished || '').localeCompare(String(a.dateModified || a.datePublished || '')));
    const assetsDir = path.join(directory, 'assets');
    for (const article of (site.articles || [])) {
      if (typeof article.image === 'string' && article.image.startsWith('/assets/')) {
        const relative = article.image.slice('/assets/'.length);
        if (!fs.existsSync(path.join(assetsDir, relative))) article.image = site.heroImage || '/assets/hero.svg';
      }
    }
    site.advertising ||= { enabled: false, publisherApproved: false, cmpConfigured: false, adsense: { enabled: false, publisherId: '' }, rsya: { enabled: false, siteId: '' }, direct: { enabled: false }, slots: {} };
    return { ...site, host: normalizeHost(entry.host || site.domain), directory };
  });
}

const sites = loadSites();
let byHost = new Map();
let localhostSites = [];
function rebuildIndexes() {
  byHost = new Map();
  localhostSites = [];
  for (const site of sites) {
    if (site.host) byHost.set(site.host, site);
    else localhostSites.push(site);
  }
}
rebuildIndexes();
const defaultSite = byHost.get(normalizeHost(config.defaultSite)) || sites.find((s) => s.host) || sites[0];

function escapeHtml(value) { return String(value || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;'); }

function icon(name) {
  const icons = {
    leaf: '<svg class="icon" viewBox="0 0 24 24"><path d="M12 2L1 21h22L12 2z" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    sun: '<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 1V3M12 21V23M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12H3M21 12H23M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" stroke="currentColor" stroke-width="2"/></svg>',
    shield: '<svg class="icon" viewBox="0 0 24 24"><path d="M12 1L3 5V6C3 16.19 15 21.87 12 23C9 21.87 1 16.19 1 6V5L12 1Z" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    signal: '<svg class="icon" viewBox="0 0 24 24"><path d="M13 2L3 14H9L17 6L13 2Z" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    arrow: '<svg class="icon" viewBox="0 0 24 24"><path d="M5 12H19M12 5L19 12L12 19" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
  };
  return icons[name] || `<svg class="icon" viewBox="0 0 24 24"><path d="M12 2L1 21h22L12 2z" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
}

function slugify(value) {
  const translit = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya' };
  const latin = String(value || '').toLowerCase().split('').map((ch) => (translit[ch] !== undefined ? translit[ch] : ch)).join('');
  return latin.replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function breadcrumbHtml(items) {
  return `<nav class="breadcrumb">${items.map((item, i) => `<a href="${escapeHtml(item.path || '/')}">${escapeHtml(item.name)}</a>${i < items.length - 1 ? '<span style="color:var(--muted);margin:0 4px">/</span>' : ''}`).join('')}</nav>`;
}

function cssString(site, home) {
  const t = site.designTokens || {};
  const v = (key, fallback) => (typeof t[key] === 'string' && t[key].trim()) ? t[key] : fallback;
  const base = home
    ? { bg: '#fafaf9', paper: '#ffffff', ink: '#1c1917', muted: '#78716c', line: '#e7e5e4', accent: '#ea580c', accentSoft: '#fff7ed', display: '"Playfair Display",Georgia,serif', body: '"Inter",system-ui,sans-serif', mono: '"JetBrains Mono",monospace' }
    : { bg: '#f8fafc', paper: '#ffffff', ink: '#0f172a', muted: '#64748b', line: '#e2e8f0', accent: '#7c3aed', accentSoft: '#f3f0ff', display: '"Fraunces",Georgia,serif', body: '"Inter",system-ui,sans-serif', mono: '"JetBrains Mono",monospace' };
  const bg = v('bg', base.bg); const paper = v('paper', base.paper); const ink = v('ink', base.ink);
  const muted = v('muted', base.muted); const line = v('line', base.line); const accent = v('accent', base.accent);
  const accentSoft = v('accentSoft', base.accentSoft); const display = v('display', base.display);
  const body = v('body', base.body); const mono = v('mono', base.mono);
  return `:root{--bg:${bg};--paper:${paper};--ink:${ink};--muted:${muted};--line:${line};--accent:${accent};--accent-soft:${accentSoft};--display:${display};--body:${body};--mono:${mono};--max:1200px;--radius:16px;--radius-sm:10px;--shadow:0 1px 3px rgba(0,0,0,.06),0 4px 16px rgba(0,0,0,.06);--shadow-lg:0 8px 32px rgba(0,0,0,.10)}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth;-webkit-font-smoothing:antialiased}
body{margin:0;background:linear-gradient(180deg,var(--bg) 0%,color-mix(in srgb,var(--bg) 90%,var(--accent) 2%) 100%);color:var(--ink);font-family:var(--body);font-size:16px;line-height:1.65;min-height:100vh}
a{color:inherit;text-decoration:none;transition:color .2s}a:hover{color:var(--accent)}
img{display:block;max-width:100%;height:auto}
.shell{max-width:var(--max);margin:0 auto;padding:0 24px}
.skip-link{position:absolute;left:-9999px;top:0;background:var(--accent);color:#fff;padding:8px 16px;z-index:100;border-radius:0 0 8px 0;font-size:14px}.skip-link:focus{left:0}
.site-header{position:sticky;top:0;z-index:50;background:rgba(255,255,255,.85);backdrop-filter:blur(12px);border-bottom:1px solid var(--line);height:68px;display:flex;align-items:center}
.header-inner{display:flex;align-items:center;justify-content:space-between;width:100%;gap:24px}
.logo{height:32px;width:auto}.logo-link{display:flex;align-items:center}
.nav{display:flex;gap:4px;align-items:center;font-size:14px;font-weight:500}
.nav a{color:var(--ink);padding:8px 12px;border-radius:8px;transition:background .2s,color .2s}
.nav a:hover{background:var(--accent-soft);color:var(--accent)}
.nav-cta{background:var(--accent);color:#fff;padding:10px 20px;border-radius:var(--radius-sm);font-weight:600;font-size:13px;transition:opacity .2s,transform .2s}
.nav-cta:hover{opacity:.9;transform:translateY(-1px);color:#fff}
.home-hero{padding:64px 0 48px;display:grid;grid-template-columns:1fr 1fr;gap:48px;align-items:center}
.hero-copy h1{font:700 clamp(36px,5vw,56px)/1.1 var(--display);letter-spacing:-.03em;margin:0 0 20px}
.hero-text{font-size:17px;color:var(--muted);max-width:520px;line-height:1.7;margin:0 0 28px}
.hero-art img{width:100%;height:400px;object-fit:cover;border-radius:var(--radius);box-shadow:var(--shadow-lg)}
.hero-caption{margin-top:12px;font-size:12px;color:var(--muted);font-family:var(--mono)}
.eyebrow{font:600 11px/1.5 var(--mono);letter-spacing:.14em;text-transform:uppercase;color:var(--accent);display:flex;align-items:center;gap:10px}
.eyebrow::before{content:"";width:24px;height:2px;background:var(--accent)}
.button{display:inline-flex;gap:10px;align-items:center;background:var(--accent);color:#fff;border:0;border-radius:var(--radius-sm);padding:14px 24px;font:600 14px var(--body);cursor:pointer;transition:transform .2s,box-shadow .2s;text-decoration:none}
.button:hover{transform:translateY(-2px);box-shadow:0 6px 20px rgba(0,0,0,.15);color:#fff}
.button.secondary{background:transparent;color:var(--ink);border:1.5px solid var(--line)}
.button.secondary:hover{border-color:var(--accent);color:var(--accent);background:var(--accent-soft)}
.signal-hero{padding:64px 0 48px;max-width:720px}
.signal-hero h1{font:700 clamp(32px,4.5vw,48px)/1.15 var(--display);letter-spacing:-.02em;margin:16px 0 20px}
.signal-hero-top{display:flex;align-items:center;gap:16px;margin-bottom:8px}
.signal-live{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--accent);font-weight:600}
.signal-live i{width:8px;height:8px;border-radius:50%;background:var(--accent);display:inline-block;animation:pulse 2s infinite}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}
.signal-art{margin-top:24px;position:relative;overflow:hidden;border-radius:var(--radius)}
.signal-art img{width:100%;height:320px;object-fit:cover}
.signal-art-label{position:absolute;top:16px;left:16px;background:var(--accent);color:#fff;padding:6px 12px;border-radius:6px;font-size:11px;font-weight:600;letter-spacing:.06em}
.signal-brand-strip{margin:24px 0;border-radius:var(--radius);overflow:hidden}
.signal-brand-strip img{width:100%;height:auto}
.home-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px;margin:24px 0}
.tile{display:flex;flex-direction:column;gap:8px;padding:24px;border:1px solid var(--line);border-radius:var(--radius);background:var(--paper);transition:transform .2s,box-shadow .2s,border-color .2s}
.tile:hover{transform:translateY(-3px);box-shadow:var(--shadow);border-color:var(--accent)}
.tile-top{font-size:28px;opacity:.7}.tile h3{font-size:15px;font-weight:600;margin:0}
.tile-note{font-size:13px;color:var(--muted);margin:0;line-height:1.5}
.articles-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:24px;margin:24px 0}
.article-card{display:flex;flex-direction:column;border:1px solid var(--line);border-radius:var(--radius);background:var(--paper);overflow:hidden;transition:transform .25s,box-shadow .25s}
.article-card:hover{transform:translateY(-4px);box-shadow:var(--shadow-lg)}
.card-art-link{position:relative;display:block;overflow:hidden}
.card-image{width:100%;height:200px;object-fit:cover;transition:transform .4s;aspect-ratio:16/9}
.article-card:hover .card-image{transform:scale(1.04)}
.card-art-badge{position:absolute;top:12px;right:12px;background:var(--accent);color:#fff;padding:4px 10px;border-radius:6px;font-size:10px;font-weight:600;letter-spacing:.06em}
.card-art-badge span{margin-left:4px}
.article-meta{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--muted);padding:14px 16px 0}
.meta-icon{font-size:14px}
.icon{width:1em;height:1em;display:inline-block;vertical-align:middle;flex-shrink:0}
.read-link .icon,.button .icon{width:14px;height:14px}
.tile-top .icon{width:22px;height:22px}
.card-art-badge .icon{width:12px;height:12px}
.article-card h3{font-size:17px;font-weight:600;margin:8px 16px 4px;line-height:1.35}
.article-card h3 a{color:var(--ink)}.article-card h3 a:hover{color:var(--accent)}
.article-card p{font-size:14px;color:var(--muted);margin:4px 16px 12px;line-height:1.6;flex:1}
.read-link{display:inline-flex;align-items:center;gap:6px;margin:0 16px 16px;font-size:13px;font-weight:600;color:var(--accent)}
.section{padding:48px 0}
.section-heading{display:flex;align-items:baseline;gap:16px;margin-bottom:24px;flex-wrap:wrap}
.section-heading .eyebrow{font-size:10px}
.section-heading h2{font:600 24px/1.2 var(--display);margin:0}
.inner-hero{padding:48px 0 24px}
.inner-hero h1{font:700 clamp(28px,4vw,40px)/1.15 var(--display);margin:8px 0 12px}
.inner-hero p{font-size:17px;color:var(--muted);max-width:640px;margin:0}
.home-note,.field-note,.signal-console,.home-ritual,.site-changes{padding:32px;border:1px solid var(--line);border-radius:var(--radius);background:var(--paper);margin-bottom:32px}
.home-note-body{display:flex;align-items:center;gap:16px}
.home-note-mark{font-size:28px}
.home-note h2,.field-note h2{font:600 20px/1.3 var(--display);margin-bottom:8px}
.home-note p,.field-note p{margin:0;color:var(--muted);line-height:1.65}
.field-note-head{display:flex;align-items:center;gap:10px;margin-bottom:14px}
.field-note-index{font:500 11px var(--mono);color:var(--muted)}
.field-note-rule{margin-top:16px;padding-top:16px;border-top:1px solid var(--line);font-size:11px;letter-spacing:.1em;color:var(--muted);text-transform:uppercase}
.console-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;flex-wrap:wrap;gap:8px}
.console-head span{font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);font-weight:600}
.console-row{display:flex;align-items:center;gap:12px;margin-bottom:10px}
.console-row b{font-size:16px;color:var(--muted);width:32px;font-family:var(--mono)}
.console-row i{font-style:normal;font-size:10px;color:var(--accent);margin-left:8px;font-weight:600}
.home-ritual{text-align:center}
.home-ritual .ritual-orbit{font-size:36px;margin-bottom:16px;display:block}
.home-ritual h2{font:600 20px/1.3 var(--display);margin:8px 0}
.home-ritual p{margin:0;color:var(--muted);line-height:1.65}
.home-stats{display:flex;gap:32px;margin-bottom:32px;flex-wrap:wrap}
.stat strong{font-size:32px;display:block;color:var(--ink);font-weight:700}
.stat span{font-size:13px;color:var(--muted)}
.home-stats .stat+.stat{padding-left:24px;border-left:1px solid var(--line)}
.how-we-help{padding:32px 0}
.how-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:20px}
.how-item{padding:24px;border:1px solid var(--line);border-radius:var(--radius);background:var(--paper)}
.how-num{font:600 14px var(--mono);color:var(--accent);margin-bottom:10px;display:block}
.how-item h4{font-size:15px;font-weight:600;margin-bottom:6px}
.how-item p{font-size:13px;color:var(--muted);line-height:1.6;margin:0}
.faq{padding:32px 0;margin-bottom:32px}
.faq-list{list-style:none;margin:0;padding:0;border:1px solid var(--line);border-radius:var(--radius);overflow:hidden}
.faq-item{border-bottom:1px solid var(--line)}.faq-item:last-child{border-bottom:none}
.faq-item summary{padding:18px 24px;font-weight:600;cursor:pointer;outline:none;font-size:15px;transition:background .2s}
.faq-item summary:hover{background:var(--bg)}
.faq-item p{padding:0 24px 18px;margin:0;color:var(--muted);line-height:1.65}
.site-changes{padding:32px;border:1px solid var(--line);border-radius:var(--radius);background:var(--paper);margin-bottom:32px}
.changes-heading{display:flex;align-items:center;gap:10px;margin-bottom:16px}
.changes-mark{font:500 11px var(--mono);color:var(--muted)}
.changes-list{list-style:none;margin:0;padding:0}
.change-item{display:flex;align-items:center;gap:10px;padding:12px 0;border-bottom:1px solid var(--line)}
.change-item:last-child{border-bottom:none}
.change-item b{font-size:14px;margin-right:6px}
.change-item p{margin:2px 0 0;font-size:13px;color:var(--muted)}
.change-category{margin-left:auto;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--accent);font-weight:600}
.change-empty{font-size:14px;color:var(--muted);padding:20px 0}
.article-layout{display:grid;grid-template-columns:1fr 280px;gap:48px;margin-top:32px}
.article-content{background:var(--paper);padding:40px;border:1px solid var(--line);border-radius:var(--radius)}
.article-content h1{font:700 clamp(26px,3.5vw,36px)/1.2 var(--display);margin-bottom:12px}
.article-content h2{font:600 22px/1.3 var(--display);margin:32px 0 12px}
.article-content p{margin-bottom:16px;line-height:1.75;color:var(--ink);font-size:16px}
.article-content section{margin-bottom:28px}
.article-meta{display:flex;align-items:center;gap:16px;margin-bottom:16px;font-size:13px;color:var(--muted);flex-wrap:wrap}
.article-deck{font-size:17px;color:var(--muted);margin-bottom:20px;line-height:1.65}
.article-cover-wrap{margin:0 0 28px;border-radius:var(--radius);overflow:hidden}
.article-cover{width:100%;height:380px;object-fit:cover}
.article-inline-image{margin:24px 0;border-radius:var(--radius);overflow:hidden}
.related-slider{padding:40px 0 20px;border-top:1px solid var(--line);margin-top:40px}
.related-slider-title{font-size:20px;margin-bottom:16px}
.related-slider-track{display:flex;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;padding-bottom:8px}
.related-slider-track::-webkit-scrollbar{height:6px}
.related-slider-track::-webkit-scrollbar-thumb{background:var(--line);border-radius:3px}
.related-card{flex:0 0 calc(20% - 13px);min-width:180px;scroll-snap-align:start;text-decoration:none;color:var(--ink);border:1px solid var(--line);border-radius:var(--radius);overflow:hidden;transition:transform .2s}
.related-card:hover{transform:translateY(-2px)}
.related-card-img{width:100%;height:120px;object-fit:cover;display:block}
.related-card-title{display:block;padding:8px 10px;font-size:13px;line-height:1.4;font-weight:500}
@media (max-width:768px){.related-card{flex:0 0 calc(50% - 8px);min-width:140px}.related-card-img{height:90px}}
.article-inline-image img{width:100%;height:300px;object-fit:cover}
.image-caption{font-size:12px;color:var(--muted);margin-top:8px;margin-bottom:24px}
.callout{padding:20px;border-radius:var(--radius-sm);background:var(--accent-soft);margin:24px 0;border-left:3px solid var(--accent)}
.callout strong{display:block;margin-bottom:6px;font-size:15px;font-weight:600}
.callout p{margin:0;font-size:14px;color:var(--ink)}
.sape-block{margin:24px 0;padding:20px;border:1px solid var(--line);border-radius:var(--radius-sm);background:var(--bg)}
.sape-block ul{margin:0;padding:0;list-style:none}
.sape-block li{margin-bottom:10px}
.sape-block li:last-child{margin-bottom:0}
.sape-block a{color:var(--ink);text-decoration:underline}
.sape-block a:hover{color:var(--accent)}
.ad-slot{margin:24px 0;padding:16px;border:1px dashed var(--line);border-radius:var(--radius-sm);background:var(--bg);text-align:center;min-height:60px}
.ad-slot-tag{display:block;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin-bottom:8px}
.toc{background:var(--paper);border:1px solid var(--line);border-radius:var(--radius);padding:24px;position:sticky;top:88px}
.toc h2{font:600 14px var(--body);margin-bottom:12px}
.toc a{display:block;padding:8px 0;font-size:13px;color:var(--ink);text-decoration:none;border-bottom:1px solid var(--line);transition:color .2s,padding-left .2s}
.toc a:last-child{border-bottom:none}
.toc a:hover{color:var(--accent);padding-left:4px}
.article-tags{margin:16px 0;display:flex;gap:8px;flex-wrap:wrap}
.article-tags a{padding:6px 14px;border:1px solid var(--line);border-radius:999px;font-size:12px;color:var(--muted);text-decoration:none;transition:all .2s}
.article-tags a:hover{border-color:var(--accent);color:var(--accent);background:var(--accent-soft)}
.breadcrumb{margin-bottom:20px;font-size:13px;color:var(--muted);display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.breadcrumb a{color:var(--accent);text-decoration:none;font-weight:500}
.breadcrumb a:hover{text-decoration:underline}
.tag-cloud{display:flex;gap:8px;flex-wrap:wrap;margin:16px 0}
.tag-cloud a{padding:6px 14px;border:1px solid var(--line);border-radius:999px;font-size:13px;color:var(--muted);text-decoration:none;transition:all .2s}
.tag-cloud a:hover{border-color:var(--accent);color:var(--accent);background:var(--accent-soft)}
.topic-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:20px 0}
.topic-tabs a{padding:8px 16px;border:1px solid var(--line);border-radius:999px;font-size:13px;font-weight:500;text-decoration:none;transition:all .2s}
.topic-tabs a:hover{border-color:var(--accent);color:var(--accent)}
.site-footer{margin-top:64px;padding:48px 0 24px;border-top:1px solid var(--line);background:var(--paper)}
.footer-inner{display:flex;flex-direction:column;gap:32px}
.footer-brand{display:flex;align-items:center;gap:16px}
.footer-logo{height:28px;width:auto}
.footer-text{font-size:14px;color:var(--muted);line-height:1.6;max-width:320px}
.footer-nav{display:flex;gap:12px 24px;font-size:13px;flex-wrap:wrap}
.footer-nav a{color:var(--ink);text-decoration:none;font-weight:500;transition:color .2s}
.footer-nav a:hover{color:var(--accent)}
.footer-copy{font-size:12px;color:var(--muted);margin-top:8px}
.pager{display:flex;gap:8px;justify-content:center;margin:32px 0}
.pager a{padding:8px 16px;border:1px solid var(--line);border-radius:var(--radius-sm);font-size:14px;font-weight:500;transition:all .2s}
.pager a:hover{border-color:var(--accent);color:var(--accent)}
@media(max-width:900px){.home-hero{grid-template-columns:1fr;gap:32px;padding:40px 0 32px}.hero-art img{height:300px}.article-layout{grid-template-columns:1fr;gap:24px}.toc{position:static}.how-grid{grid-template-columns:1fr}.articles-grid{grid-template-columns:repeat(2,1fr)}.home-tiles{grid-template-columns:repeat(2,1fr)}}
@media(max-width:640px){.shell{padding:0 16px}.site-header{height:60px}.logo{height:24px}.nav{gap:2px}.nav a{padding:6px 8px;font-size:12px}.nav-cta{display:none}.home-hero{padding:32px 0 24px}.hero-copy h1{font-size:32px}.hero-art img{height:240px}.articles-grid{grid-template-columns:1fr}.home-tiles{grid-template-columns:1fr}.section{padding:32px 0}.section-heading h2{font-size:20px}.inner-hero{padding:32px 0 16px}.inner-hero h1{font-size:26px}.article-content{padding:24px}.article-cover{height:220px}.home-stats{gap:16px}.stat strong{font-size:24px}.footer-nav{gap:8px 16px}}
.magazine-grid{display:grid;grid-template-columns:2fr 1fr;gap:24px;margin:24px 0}
.magazine-hero{display:flex;flex-direction:column;border:1px solid var(--line);border-radius:var(--radius);background:var(--paper);overflow:hidden}
.magazine-hero .card-art-link img{width:100%;height:360px;object-fit:cover}
.magazine-body{padding:24px}
.magazine-body h2{font:600 24px/1.2 var(--display);margin:8px 0 12px}
.magazine-body h2 a{color:var(--ink)}.magazine-body h2 a:hover{color:var(--accent)}
.magazine-body p{font-size:15px;color:var(--muted);line-height:1.6;margin:0 0 16px}
.magazine-side{display:flex;flex-direction:column;gap:16px}
.magazine-side-card{display:flex;gap:12px;padding:12px;border:1px solid var(--line);border-radius:var(--radius-sm);background:var(--paper);transition:transform .2s,box-shadow .2s}
.magazine-side-card:hover{transform:translateY(-2px);box-shadow:var(--shadow)}
.magazine-side-card img{width:80px;height:80px;object-fit:cover;border-radius:8px;flex-shrink:0}
.magazine-side-card h3{font-size:14px;font-weight:600;margin:0 0 4px;line-height:1.3}
.magazine-side-card h3 a{color:var(--ink)}.magazine-side-card h3 a:hover{color:var(--accent)}
.magazine-side-card p{font-size:12px;color:var(--muted);margin:0;line-height:1.5}
@media(max-width:768px){.magazine-grid{grid-template-columns:1fr}.magazine-hero .card-art-link img{height:240px}}
.home-poll{margin:24px 0;padding:20px;border:1px solid var(--line);border-radius:var(--radius);background:var(--paper)}
.home-poll h3{font:600 16px/1.3 var(--display);margin:0 0 12px}
.home-poll .poll-option{display:flex;align-items:center;gap:10px;padding:8px 12px;margin:6px 0;border:1px solid var(--line);border-radius:var(--radius-sm);cursor:pointer;transition:background .2s,border-color .2s}
.home-poll .poll-option:hover{background:var(--accent-soft);border-color:var(--accent)}
.home-poll .poll-option input{accent-color:var(--accent)}
.home-poll .poll-bar{height:6px;background:var(--line);border-radius:3px;margin-top:4px;overflow:hidden}
.home-poll .poll-bar-fill{height:100%;background:var(--accent);border-radius:3px;transition:width .6s ease}
.home-poll .poll-result{display:none;margin-top:12px}
.home-poll.voted .poll-options{display:none}
.home-poll.voted .poll-result{display:block}
.tech-checklist{margin:24px 0;padding:20px;border:1px solid var(--line);border-radius:var(--radius);background:var(--paper)}
.tech-checklist h3{font:600 16px/1.3 var(--display);margin:0 0 12px}
.tech-checklist .check-item{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--line);cursor:pointer}
.tech-checklist .check-item:last-child{border-bottom:none}
.tech-checklist .check-item.done{text-decoration:line-through;opacity:.6}
.tech-checklist .check-item input{accent-color:var(--accent)}
.tech-checklist .progress{height:8px;background:var(--line);border-radius:4px;margin:12px 0;overflow:hidden}
.tech-checklist .progress-fill{height:100%;background:var(--accent);border-radius:4px;transition:width .4s ease}
.tech-chart{margin:24px 0;padding:20px;border:1px solid var(--line);border-radius:var(--radius);background:var(--paper);text-align:center}
.tech-chart canvas{max-width:100%;height:200px}
.site-dialog{position:fixed;inset:0;background:rgba(0,0,0,.5);display:none;align-items:center;justify-content:center;z-index:1000;padding:20px}
.site-dialog.open{display:flex}
.site-dialog .dialog-box{background:var(--paper);border-radius:var(--radius);padding:24px;max-width:480px;width:100%;box-shadow:var(--shadow-lg);position:relative}
.site-dialog .dialog-close{position:absolute;top:12px;right:16px;background:none;border:none;font-size:24px;cursor:pointer;color:var(--muted)}
.site-dialog .dialog-box h3{font:600 18px/1.3 var(--display);margin:0 0 8px}
.site-dialog .dialog-box p{color:var(--muted);font-size:14px;line-height:1.6}
.reveal{opacity:0;transform:translateY(20px);transition:opacity .6s ease,transform .6s ease}
.reveal.visible{opacity:1;transform:translateY(0)}
.card-tilt{transition:transform .3s ease}
.card-tilt:hover{transform:perspective(600px) rotateX(2deg) rotateY(-2deg) translateY(-4px)}
${SITE_EXTRA_CSS}`;
}

function layout(site, pageTitle, body, section, meta) {
  const home = site.theme === 'home';
  const groups = site.groups || [];
  const categories = Array.isArray(site.categories) && site.categories.length ? site.categories : groups;
  const nav = categories.slice(0, 7).map((g) => {
    const id = g.id || g.slug || g.title;
    return `<a href="/category/${encodeURIComponent(id)}">${escapeHtml(g.label || g.title || g)}</a>`;
  }).join('');
  const cta = '';
  const isCom = String(site.domain || site.host || '').toLowerCase().endsWith('.com');
  const langSwitcher = isCom ? `<select class="lang-switch" onchange="switchLang(this.value)">${["en","zh","fr","de","ja","pt","es","ur","hi"].map(function(l){ return "<option value=\"" + l + "\"" + (site.lang===l?" selected":"") + ">" + l.toUpperCase() + "</option>"; }).join("")}</select>` : '';
  const themeToggle = `<button class="theme-toggle" type="button" onclick="toggleTheme()" aria-label="Theme">🌙</button>`;
  return `<!DOCTYPE html><html lang="${escapeHtml(site.lang || 'ru')}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${escapeHtml(pageTitle)} — ${escapeHtml(site.brand || site.title)}</title><link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="alternate" type="application/rss+xml" title="${escapeHtml(site.brand || site.title)} — RSS" href="/rss.xml"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,300;9..144,400;9..144,500;9..144,600;9..144,700&family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet"><style>${cssString(site, home)}</style><script>(function(){var m=document.cookie.match(/(?:^| )theme=([^;]+)/);if(m&&decodeURIComponent(m[1])==="dark")document.documentElement.classList.add("dark");})();</script></head><body class="theme-${escapeHtml(site.theme)} layout-${escapeHtml(site.layoutVariant || 'v1')}"><a class="skip-link" href="#main">К основному содержанию</a><header class="site-header"><div class="shell header-inner"><a class="logo-link" href="/" aria-label="${escapeHtml(site.brand || site.title)} — на главную"><img class="logo" src="/assets/logo.svg" alt="${escapeHtml(site.brand || site.title)}"></a><nav class="nav" aria-label="Основная навигация">${nav}</nav>${langSwitcher}${themeToggle}${cta}</div></header><main id="main">${body}</main><footer class="site-footer"><div class="shell footer-inner"><div class="footer-brand"><img class="footer-logo" src="/assets/logo.svg" alt="${escapeHtml(site.brand || site.title)}"><div class="footer-text">${escapeHtml(site.tagline || site.description)}</div></div><nav class="footer-nav">${categories.map((g) => `<a href="/category/${encodeURIComponent(g.id || g.slug)}">${escapeHtml(g.label || g.title || g)}</a>`).join('')}<a href="/about">${home ? (String(site.domain||site.host||"").toLowerCase().endsWith(".com")?"About":"О журнале") : (String(site.domain||site.host||"").toLowerCase().endsWith(".com")?"About":"О редакции")}</a><a href="/author">${String(site.domain||site.host||"").toLowerCase().endsWith(".com")?"Author":"Автор"}</a><a href="/faq">${String(site.domain||site.host||"").toLowerCase().endsWith(".com")?"FAQ":"Вопросы и ответы"}</a><a href="/contacts">${String(site.domain||site.host||"").toLowerCase().endsWith(".com")?"Contacts":"Контакты"}</a><a href="/privacy">${String(site.domain||site.host||"").toLowerCase().endsWith(".com")?"Privacy":"Конфиденциальность"}</a><a href="/catalog">${String(site.domain||site.host||"").toLowerCase().endsWith(".com")?"All articles":"Все материалы"}</a></nav><p class="footer-copy">${escapeHtml(site.footerNote || `© ${new Date().getFullYear()} ${site.brand || site.title}. Материалы носят информационный характер.`)}</p></div></footer></body><script>function getCookie(n){var m=document.cookie.match(new RegExp("(^| )"+n+"=([^;]+)"));return m?decodeURIComponent(m[2]):"";}function setCookie(n,v){document.cookie=n+"="+encodeURIComponent(v)+";path=/;max-age=31536000;SameSite=Lax";}function applyTheme(){if(getCookie("theme")==="dark")document.body.classList.add("dark");}function switchLang(lang){setCookie("lang",lang);var path=location.pathname.replace(new RegExp("^/(en|zh|fr|de|ja|pt|es|ur|hi)/"),"/"); if(lang==="en") location.href=path; else location.href="/"+lang+path;} function toggleTheme(){var b=document.body;b.classList.toggle("dark");setCookie("theme",b.classList.contains("dark")?"dark":"light");}applyTheme();</script></html>`;
}

function renderHome(site) {
  const home = site.theme === 'home';
  const cards = site.articles.map((article) => `<article class="article-card"><a class="card-art-link" href="/${encodeURIComponent(article.slug)}"><img class="card-image" loading="lazy" src="${escapeHtml(article.image)}" alt="${escapeHtml(article.imageAlt || article.title)}"><span class="card-art-badge">${home ? icon('sun') : icon('shield')}<span>${home ? 'ЗАМЕТКА' : 'РАЗБОР'}</span></span></a><div class="article-meta"><span class="meta-icon">${home ? icon('leaf') : icon('signal')}</span>${escapeHtml(article.categoryLabel || article.category || site.category)}</div><h3><a href="/article/${encodeURIComponent(article.slug)}">${escapeHtml(article.title)}</a></h3><p>${escapeHtml(article.excerpt)}</p><a class="read-link" href="/article/${encodeURIComponent(article.slug)}">${escapeHtml(T(site.lang, 'read'))} ${icon('arrow')}</a></article>`).join('');
  const groups = site.groups || [];
  const categories = Array.isArray(site.categories) && site.categories.length ? site.categories : groups;
  const tiles = categories.map((section, index) => `<a class="tile" href="/category/${encodeURIComponent(section.id || section.slug)}"><div class="tile-top">${icon(section.icon || (home ? ['leaf', 'sun', 'leaf'][index % 3] : ['shield', 'signal', 'arrow'][index % 3]))}</div><h3>${escapeHtml(section.label || section.title)}</h3><p class="tile-note">${escapeHtml(section.description || '')}</p></a>`).join('');
  const stats = (site.stats || []).map((item) => `<div class="stat"><strong>${escapeHtml(item.value)}</strong><span>${escapeHtml(item.label)}</span></div>`).join('');
  const homePoll = home ? `<section class="shell section" id="poll"><div class="section-heading"><span class="eyebrow">Голосование редакции</span><h2>Какой стиль вам ближе?</h2></div><div class="home-poll" id="homePoll"><div class="poll-options"><label class="poll-option"><input type="radio" name="style" value="scandi"> Скандинавский — светлый и функциональный</label><label class="poll-option"><input type="radio" name="style" value="japandi"> Джапанди — минимализм + тепло</label><label class="poll-option"><input type="radio" name="style" value="loft"> Лофт — бетон и металл</label><label class="poll-option"><input type="radio" name="style" value="wabi"> Ваби-саби — ручная работа и несовершенство</label></div><button class="button" onclick="submitPoll()" style="margin-top:8px">Проголосовать</button><div class="poll-result" id="pollResult"><p style="margin-bottom:8px">Спасибо за голос! Результаты:</p><div style="margin:6px 0"><span style="font-size:13px">Скандинавский</span><div class="poll-bar"><div class="poll-bar-fill" style="width:38%"></div></div></div><div style="margin:6px 0"><span style="font-size:13px">Джапанди</span><div class="poll-bar"><div class="poll-bar-fill" style="width:27%"></div></div></div><div style="margin:6px 0"><span style="font-size:13px">Лофт</span><div class="poll-bar"><div class="poll-bar-fill" style="width:21%"></div></div></div><div style="margin:6px 0"><span style="font-size:13px">Ваби-саби</span><div class="poll-bar"><div class="poll-bar-fill" style="width:14%"></div></div></div></div></div></section>` : '';
const techChecklist = !home ? `<section class="shell section" id="checklist"><div class="section-heading"><span class="eyebrow">Интерактивный чек-лист</span><h2>Проверьте свою цифровую безопасность</h2></div><div class="tech-checklist" id="techChecklist"><div class="check-item" onclick="toggleCheck(this)"><input type="checkbox"> <span>Уникальные пароли для каждого аккаунта</span></div><div class="check-item" onclick="toggleCheck(this)"><input type="checkbox"> <span>Включена двухфакторная аутентификация</span></div><div class="check-item" onclick="toggleCheck(this)"><input type="checkbox"> <span>Регулярные резервные копии данных</span></div><div class="check-item" onclick="toggleCheck(this)"><input type="checkbox"> <span>Обновлена ОС и приложения</span></div><div class="check-item" onclick="toggleCheck(this)"><input type="checkbox"> <span>Проверены настройки приватности</span></div><div class="progress"><div class="progress-fill" id="checkProgress" style="width:0%"></div></div><p id="checkStatus" style="font-size:13px;color:var(--muted)">Выполнено: 0 из 5</p></div><canvas id="threatChart" width="400" height="200" style="margin-top:16px"></canvas></section>` : '';
  const feature = home
    ? `<aside class="home-note shell"><span class="eyebrow">ЗАМЕТКА РЕДАКЦИИ · 01</span><div class="home-note-body"><span class="home-note-mark" aria-hidden="true">✳</span><div><h2>${escapeHtml(site.featureTitle)}</h2><p>${escapeHtml(site.featureText)}</p></div></div></aside>`
    : `<section class="shell field-note"><div class="field-note-head"><span class="eyebrow">SIGNAL / EDITORIAL RULE</span><span class="field-note-index">01 — 03</span></div><h2>${escapeHtml(site.featureTitle)}</h2><p>${escapeHtml(site.featureText)}</p><div class="field-note-rule"><span></span><span>ПРОВЕРЯЙТЕ ИСТОЧНИКИ · УТОЧНЯЙТЕ ГРАНИЦЫ</span></div></section>`;
  const homeHero = `<section class="shell home-hero"><div class="hero-copy"><span class="eyebrow">${escapeHtml(site.heroKicker)}</span><h1>${escapeHtml(site.heroTitle)}</h1><p class="hero-text">${escapeHtml(site.heroText)}</p><a class="button" href="#stories">${escapeHtml(site.heroButton)} ${icon('arrow')}</a></div><div class="hero-art home-art"><img src="${escapeHtml(site.heroImage)}" alt="${escapeHtml(site.heroImageAlt)}"><span class="hero-caption">УГОЛОК ДОМА · ЗАМЕТКА 01</span></div></section>`;
  const techHero = `<section class="shell signal-hero"><div class="signal-hero-top"><span class="eyebrow">${escapeHtml(site.heroKicker)}</span><span class="signal-live"><i></i> РЕДАКЦИОННЫЙ СИГНАЛ · RU</span></div><h1>${escapeHtml(site.heroTitle)}</h1><div class="signal-hero-bottom"><p class="hero-text">${escapeHtml(site.heroText)}</p><a class="button" href="#stories">${icon('shield')}${escapeHtml(site.heroButton)} ${icon('arrow')}</a></div><div class="signal-brand-strip"><img src="/assets/editorial-brand-strip.svg" alt="${escapeHtml(site.brand || site.title)}: источник, проверка, понятный шаг"></div><div class="signal-art"><img src="${escapeHtml(site.heroImage)}" alt="${escapeHtml(site.heroImageAlt)}"><span class="signal-art-label">FIELD NOTE / 001</span><span class="signal-art-cross" aria-hidden="true">＋</span></div></section>`;
  const topicSection = `<section class="shell section" id="topics"><div class="section-heading"><span class="eyebrow">${home ? 'Комнаты и привычки' : 'Карта цифровых тем'}</span><h2>${home ? 'С чего начнём сегодня?' : 'Выберите вектор проверки'}</h2></div><div class="home-tiles">${tiles}</div></section>`;
  const storyCards = home
    ? `<div class="magazine-grid">${(site.publishedArticles || []).slice(0, 1).map((a) => `<article class="magazine-hero"><a class="card-art-link" href="/article/${encodeURIComponent(a.slug)}"><img class="card-image" loading="lazy" src="${escapeHtml(a.image)}" alt="${escapeHtml(a.imageAlt || a.title)}"></a><div class="magazine-body"><span class="eyebrow">${escapeHtml(a.categoryLabel || a.category)}</span><h2><a href="/article/${encodeURIComponent(a.slug)}">${escapeHtml(a.title)}</a></h2><p>${escapeHtml(a.excerpt)}</p><a class="read-link" href="/article/${encodeURIComponent(a.slug)}">${escapeHtml(T(site.lang, 'read'))} ${icon('arrow')}</a></div></article>`).join('')}<div class="magazine-side">${(site.publishedArticles || []).slice(1, 4).map((a) => `<article class="magazine-side-card"><a href="/article/${encodeURIComponent(a.slug)}"><img src="${escapeHtml(a.image)}" alt="${escapeHtml(a.imageAlt || a.title)}" loading="lazy"><div><h3>${escapeHtml(a.title)}</h3><p>${escapeHtml(a.excerpt)}</p></div></a></article>`).join('')}</div></div><p style="text-align:center;margin-top:20px"><a class="button secondary" href="/catalog">Все материалы (${(site.publishedArticles || []).length}) ${icon('arrow')}</a></p>`
    : `<div class="articles-grid">${(site.publishedArticles || []).slice(0, 6).map((article) => `<article class="article-card"><a class="card-art-link" href="/article/${encodeURIComponent(article.slug)}"><img class="card-image" loading="lazy" src="${escapeHtml(article.image)}" alt="${escapeHtml(article.imageAlt || article.title)}"><span class="card-art-badge">${icon('shield')}<span>${article.type === 'review' ? 'ОБЗОР' : article.type === 'guide' ? 'ГАЙД' : 'СОВЕТ'}</span></span></a><div class="article-meta"><span class="meta-icon">${icon('signal')}</span>${escapeHtml(article.categoryLabel || article.category)}</div><h3><a href="/article/${encodeURIComponent(article.slug)}">${escapeHtml(article.title)}</a></h3><p>${escapeHtml(article.excerpt)}</p><a class="read-link" href="/article/${encodeURIComponent(article.slug)}">${escapeHtml(T(site.lang, 'read'))} ${icon('arrow')}</a></article>`).join('')}</div><p style="text-align:center;margin-top:20px"><a class="button secondary" href="/catalog">Все материалы (${(site.publishedArticles || []).length}) ${icon('arrow')}</a></p>`;
  const storySection = `<section class="shell section" id="stories"><div class="section-heading"><span class="eyebrow">${home ? 'Свежие заметки из дома' : 'Последние разборы'}</span><h2>${home ? 'Идеи для повседневного уюта.' : 'Разборы с понятными шагами.'}</h2></div>${storyCards}</section>`;
  const homeSignature = `<section class="shell home-ritual"><span class="ritual-orbit" aria-hidden="true">${icon('sun')}</span><div><span class="eyebrow">МАЛЕНЬКИЙ РИТУАЛ</span><h2>${escapeHtml(site.noteTitle)}</h2><p>${escapeHtml(site.noteText)}</p></div><a class="button secondary" href="/about">Знакомство с журналом ${icon('arrow')}</a></section>`;
  const signalSignature = `<section class="shell signal-console"><div class="console-head"><span>FIELD CONSOLE</span><span>NO. 01 / DAILY CHECK</span></div><div class="console-row"><b>01</b><span>Найдите первоисточник</span><i>VERIFY</i></div><div class="console-row"><b>02</b><span>Проверьте дату и затронутые версии</span><i>CHECK</i></div><div class="console-row"><b>03</b><span>Применяйте шаг только к своему устройству</span><i>APPLY</i></div></section>`;
  const statsSection = stats ? `<section class="shell home-stats">${stats}</section>` : '';
  const howSection = `<section class="shell how-we-help"><div class="section-heading"><span class="eyebrow">КАК МЫ МОЖЕМ ПОМОЧЬ</span><h2>Практические шаги без паники</h2></div><div class="how-grid"><div class="how-item"><span class="how-num">01</span><h4>Находим первоисточник</h4><p>Сверяем факты с документацией производителей.</p></div><div class="how-item"><span class="how-num">02</span><h4>Проверяем на себе</h4><p>Тестируем решения у себя дома.</p></div><div class="how-item"><span class="how-num">03</span><h4>Говорим о границах</h4><p>Ни одна настройка не даёт абсолютной защиты.</p></div></div></section>`;
  const faqItems = (Array.isArray(site.faq) && site.faq.length) ? site.faq : [
    { question: 'О чём этот журнал?', answer: site.description },
    { question: 'Кто пишет материалы?', answer: `Редакция ${(site.author && site.author.name) || 'редакция'} и приглашённые авторы.` },
    { question: 'Есть ли на сайте реклама?', answer: 'Рекламные блоки помечены словом «Реклама» и загружаются только после вашего согласия.' },
  ];
  const faqSection = `<section class="shell faq"><div class="section-heading"><span class="eyebrow">${String(site.domain||site.host||"").toLowerCase().endsWith(".com")?"FAQ":"Вопросы и ответы"}</span><h2>Коротко о главном</h2></div><div class="faq-list">${faqItems.map((item) => `<details class="faq-item"><summary>${escapeHtml(item.question)}</summary><p>${escapeHtml(item.answer)}</p></details>`).join('')}</div></section>`;
  const changesSection = `<section class="shell site-changes"><div class="changes-heading"><span class="eyebrow">ЖУРНАЛ ИЗМЕНЕНИЙ</span><h2>Что нового на сайте</h2></div><ol class="changes-list"></ol></section>`;
  const homeSape = sapeClient.getLinksHtml(site, undefined, { label: T(site.lang, 'usefulLinks') });
  const rendererMap = {
    poll: homePoll,
    checklist: techChecklist,
    hero: home ? homeHero : techHero,
    topics: topicSection,
    feature,
    articles: storySection,
    stats: statsSection,
    how: howSection,
    faq: faqSection,
    note: home ? homeSignature : signalSignature,
    changes: changesSection,
    sape: homeSape,
  };
  const order = (Array.isArray(site.homeBlocks) && site.homeBlocks.length)
    ? site.homeBlocks
    : (home ? ['hero', 'topics', 'poll', 'articles', 'stats', 'feature', 'how', 'note'] : ['hero', 'topics', 'checklist', 'articles', 'stats', 'feature', 'how', 'faq', 'note']);
  const body = order.map((key) => rendererMap[key] || '').join('') + renderAdSlot(site, 'home-after-feature');
  return { status: 200, html: layout(site, site.title, body, 'home', { path: '/', title: `${site.title} · ${site.brand}` }) };
}

function renderCatalog(site, page) {
  const home = site.theme === 'home';
  const perPage = 12;
  const all = site.publishedArticles || [];
  const totalPages = Math.max(1, Math.ceil(all.length / perPage));
  const current = Math.min(Math.max(1, Number(page) || 1), totalPages);
  const slice = all.slice((current - 1) * perPage, current * perPage);
  const cards = slice.map((article) => `<article class="article-card"><a class="card-art-link" href="/article/${encodeURIComponent(article.slug)}"><img class="card-image" loading="lazy" src="${escapeHtml(article.image)}" alt="${escapeHtml(article.imageAlt || article.title)}"><span class="card-art-badge">${home ? icon('sun') : icon('shield')}<span>${escapeHtml(article.type === 'review' ? 'ОБЗОР' : article.type === 'guide' ? 'ГАЙД' : 'СОВЕТ')}</span></span></a><div class="article-meta"><span class="meta-icon">${home ? icon('leaf') : icon('signal')}</span>${escapeHtml(article.categoryLabel || article.category || site.category)}</div><h3><a href="/article/${encodeURIComponent(article.slug)}">${escapeHtml(article.title)}</a></h3><p>${escapeHtml(article.excerpt)}</p><a class="read-link" href="/article/${encodeURIComponent(article.slug)}">${escapeHtml(T(site.lang, 'read'))} ${icon('arrow')}</a></article>`).join('');
  const pager = totalPages > 1 ? `<nav class="pager" style="display:flex;gap:8px;justify-content:center;margin:24px 0">${Array.from({length: totalPages}, (_, i) => `<a href="/catalog?page=${i+1}" style="padding:6px 12px;border:1px solid var(--line);border-radius:8px;${i+1===current?'background:var(--accent);color:#fff;':''}">${i+1}</a>`).join('')}</nav>` : '';
  const body = `<section class="shell inner-hero"><span class="eyebrow">Каталог</span><h1>${escapeHtml(T(site.lang, 'materials'))} ${escapeHtml(site.title || '')}</h1><p>Советы, обзоры и гайды по всем темам сайта.</p></section><section class="shell section"><div class="articles-grid">${cards}</div>${pager}</section>`;
  return { status: 200, html: layout(site, T(site.lang, 'materials'), body, 'catalog', { path: '/catalog', title: `Каталог · ${site.brand}` }) };
}

function renderCategory(site, catSlug, page, topic) {
  const home = site.theme === 'home';
  const categories = Array.isArray(site.categories) && site.categories.length ? site.categories : (site.groups || []);
  const cat = categories.find((c) => (c.id || c.slug) === catSlug);
  const label = cat ? (cat.label || cat.title || catSlug) : catSlug;
  let articles = (site.publishedArticles || []).filter((a) => (a.category || a.group) === catSlug);
  if (topic) articles = articles.filter((a) => a.topic === topic || slugify(a.topicLabel || '') === topic);
  const perPage = 12;
  const totalPages = Math.max(1, Math.ceil(articles.length / perPage));
  const current = Math.min(Math.max(1, Number(page) || 1), totalPages);
  const slice = articles.slice((current - 1) * perPage, current * perPage);
  const cards = slice.map((article) => `<article class="article-card"><a class="card-art-link" href="/article/${encodeURIComponent(article.slug)}"><img class="card-image" loading="lazy" src="${escapeHtml(article.image)}" alt="${escapeHtml(article.imageAlt || article.title)}"><span class="card-art-badge">${home ? icon('sun') : icon('shield')}<span>${escapeHtml(article.type === 'review' ? 'ОБЗОР' : article.type === 'guide' ? 'ГАЙД' : 'СОВЕТ')}</span></span></a><div class="article-meta"><span class="meta-icon">${home ? icon('leaf') : icon('signal')}</span>${escapeHtml(article.topicLabel || article.topic || '')}</div><h3><a href="/article/${encodeURIComponent(article.slug)}">${escapeHtml(article.title)}</a></h3><p>${escapeHtml(article.excerpt)}</p><a class="read-link" href="/article/${encodeURIComponent(article.slug)}">${escapeHtml(T(site.lang, 'read'))} ${icon('arrow')}</a></article>`).join('');
  const pager = totalPages > 1 ? `<nav class="pager" style="display:flex;gap:8px;justify-content:center;margin:24px 0">${Array.from({length: totalPages}, (_, i) => `<a href="/category/${encodeURIComponent(catSlug)}?${topic ? `topic=${encodeURIComponent(topic)}&` : ''}page=${i+1}" style="padding:6px 12px;border:1px solid var(--line);border-radius:8px;${i+1===current?'background:var(--accent);color:#fff;':''}">${i+1}</a>`).join('')}</nav>` : '';
  const topicTabs = cat && Array.isArray(cat.topics) && cat.topics.length ? `<div class="topic-tabs" style="display:flex;gap:8px;flex-wrap:wrap;margin:16px 0">${cat.topics.map((t) => { const ts = slugify(t); const active = topic === ts; return `<a href="/category/${encodeURIComponent(catSlug)}?topic=${encodeURIComponent(ts)}" style="padding:6px 14px;border:1px solid ${active ? 'var(--accent)' : 'var(--line)'};border-radius:999px;font-size:13px;text-decoration:none;color:${active ? 'var(--accent)' : 'var(--ink)'};background:${active ? 'var(--accent-soft)' : 'transparent'}">${escapeHtml(t)}</a>`; }).join('')}<a href="/category/${encodeURIComponent(catSlug)}" style="padding:6px 14px;border:1px solid ${!topic ? 'var(--accent)' : 'var(--line)'};border-radius:999px;font-size:13px;text-decoration:none;color:${!topic ? 'var(--accent)' : 'var(--ink)'};background:${!topic ? 'var(--accent-soft)' : 'transparent'}">Все</a></div>` : '';
  const heading = topic ? (cat.topics.find((t) => slugify(t) === topic) || topic) : label;
  const body = `<section class="shell inner-hero"><span class="eyebrow">${escapeHtml(T(site.lang, "catalog"))}</span><h1>${escapeHtml(heading)}</h1><p>Материалы${topic ? ' по теме' : ' категории'} «${escapeHtml(topic ? (cat.topics.find((t) => slugify(t) === topic) || topic) : label)}».</p></section>${topicTabs}<section class="shell section"><div class="articles-grid">${cards || '<p>Материалов пока нет.</p>'}</div>${pager}</section>`;
  return { status: 200, html: layout(site, label, body, 'category', { path: `/category/${encodeURIComponent(catSlug)}`, title: `${label} · ${site.brand}` }) };
}

function renderRelatedSlider(site, article) {
  const others = (site.publishedArticles || []).filter((a) => a.slug !== article.slug);
  if (!others.length) return '';
  const group = article.group || article.category;
  const tags = Array.isArray(article.tags) ? article.tags : [];
  const preferred = others.filter((a) => (a.group || a.category) === group || (Array.isArray(a.tags) && a.tags.some((t) => tags.includes(t))));
  const pool = preferred.length >= 5 ? preferred : others;
  // Fisher-Yates shuffle
  const shuffled = pool.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const picks = shuffled.slice(0, Math.min(10, shuffled.length));
  if (!picks.length) return '';
  const cards = picks.map((a) => `<a class="related-card" href="/article/${encodeURIComponent(a.slug)}"><img class="related-card-img" loading="lazy" src="${escapeHtml(a.image)}" alt="${escapeHtml(a.imageAlt || a.title)}"><span class="related-card-title">${escapeHtml(a.title)}</span></a>`).join('');
  return `<section class="related-slider"><div class="shell"><h2 class="related-slider-title">${escapeHtml(T(site.lang, 'relatedTitle'))}</h2><div class="related-slider-track" id="related-slider-track">${cards}</div></div></section>`;
}

function renderArticle(site, article) {
  const home = site.theme === 'home';
  const sectionHtml = article.sections.map((section, index) => {
    const paragraphs = (section.paragraphs || []).map((text) => `<p>${escapeHtml(text)}</p>`).join('');
    const list = section.list?.length ? `<ul>${section.list.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` : '';
    const note = index === 2 ? `<aside class="callout"><strong>${home ? T(site.lang, 'note') : T(site.lang, 'important')}</strong><p>${home ? 'Впечатление зависит от освещения, планировки и ваших повседневных привычек.' : 'Пункты меню и условия работы зависят от модели устройства и актуальных настроек производителя.'}</p></aside>` : '';
    return `<section id="section-${index + 1}"><h2>${escapeHtml(section.heading)}</h2>${paragraphs}${note}${list}</section>`;
  }).join('');
  const articleSape = sapeClient.getLinksHtml(site, undefined, { label: T(site.lang, 'usefulLinks') });
  const reactionStat = getStat(loadStats(), site, article.slug);
  const reactionHtml = `<div class="article-reactions"><button type="button" onclick="reactArticle('${article.slug}','like')">👍 <span id="like-count">${reactionStat.likes}</span></button><button type="button" onclick="reactArticle('${article.slug}','dislike')">👎 <span id="dislike-count">${reactionStat.dislikes}</span></button><span class="view-count">Views: ${reactionStat.views}</span></div>`;
  const tagsHtml = Array.isArray(article.tags) && article.tags.length ? `<div class="article-tags" style="margin:16px 0;display:flex;gap:8px;flex-wrap:wrap">${article.tags.map((t) => `<a href="/tag/${encodeURIComponent(t)}" style="padding:4px 10px;border:1px solid var(--line);border-radius:999px;font-size:12px;color:var(--muted);text-decoration:none">#${escapeHtml(t)}</a>`).join('')}</div>` : '';
  const breadcrumb = [{ name: T(site.lang, 'home'), path: '/' }, { name: article.categoryLabel || article.category || site.category, path: `/category/${encodeURIComponent(article.category || '')}` }, { name: article.title }];
  const relatedSlider = renderRelatedSlider(site, article);
  const body = `<div class="shell article-layout"><article class="article-content">${breadcrumbHtml(breadcrumb)}<span class="eyebrow">${escapeHtml(article.categoryLabel || article.category || site.category)}</span><h1>${escapeHtml(article.title)}</h1><p class="article-deck">${escapeHtml(article.excerpt)}</p><div class="article-meta"><span>${escapeHtml(T(site.lang, 'editor'))} ${escapeHtml(site.title)}</span><span>${escapeHtml(article.readingTime || '')}</span></div>${reactionHtml}${tagsHtml}${article.image ? `<figure class="article-cover-wrap"><img class="article-cover" src="${escapeHtml(article.image)}" alt="${escapeHtml(article.imageAlt || article.title)}" loading="eager">${article.imageAlt ? `<figcaption class="image-caption">${escapeHtml(article.imageAlt)}</figcaption>` : ''}</figure>` : ''}${sectionHtml}${articleSape}<p><a class="read-link" href="/catalog">${icon('arrow')} ${escapeHtml(T(site.lang, 'backToCatalog'))}</a></p></article><script>function reactArticle(slug,type){fetch('/api/react?slug='+encodeURIComponent(slug)+'&type='+encodeURIComponent(type)).then(function(r){return r.json();}).then(function(d){var l=document.getElementById('like-count');var dl=document.getElementById('dislike-count');if(l)l.textContent=d.likes;if(dl)dl.textContent=d.dislikes;});}</script><aside class="toc"><h2>${escapeHtml(T(site.lang, 'inThisArticle'))}</h2>${article.sections.map((s, i) => `<a href="#section-${i + 1}">${escapeHtml(s.heading)}</a>`).join('')}<div style="margin-top:16px;padding-top:16px;border-top:1px solid var(--line)"><h2 style="font-size:12px;margin-bottom:8px">${escapeHtml(T(site.lang, 'tags'))}</h2>${tagsHtml}</div><a href="/about">${escapeHtml(T(site.lang, 'editorialApproach'))}</a></aside></div>${relatedSlider}`;
  return { status: 200, html: layout(site, article.title, body, 'article', { path: `/${encodeURIComponent(article.slug)}`, title: article.title }) };
}

function renderGroup(site, groupSlug) {
  const groups = site.groups || site.navSections || site.topics.map((t, i) => ({ id: t, label: t, slug: t, icon: site.theme === 'home' ? ['leaf', 'sun', 'leaf'][i % 3] : ['shield', 'signal', 'arrow'][i % 3] }));
  const group = groups.find((g) => (g.id || g.slug || g.title) === groupSlug);
  const label = group ? (group.label || group.title || groupSlug) : groupSlug;
  const articles = group ? (site.publishedArticles || []).filter((a) => (a.group || groupSlug) === groupSlug) : (site.publishedArticles || []);
  const cards = articles.map((article) => `<article class="article-card"><a class="card-art-link" href="/article/${encodeURIComponent(article.slug)}"><img class="card-image" loading="lazy" src="${escapeHtml(article.image)}" alt="${escapeHtml(article.imageAlt || article.title)}"></a><div class="article-meta"><span class="meta-icon">${site.theme === 'home' ? icon('leaf') : icon('signal')}</span>${escapeHtml(article.categoryLabel || article.category || site.category)}</div><h3><a href="/article/${encodeURIComponent(article.slug)}">${escapeHtml(article.title)}</a></h3><p>${escapeHtml(article.excerpt)}</p><a class="read-link" href="/article/${encodeURIComponent(article.slug)}">${escapeHtml(T(site.lang, 'read'))} ${icon('arrow')}</a></article>`).join('');
  const body = `<section class="shell inner-hero"><span class="eyebrow">${escapeHtml(T(site.lang, "group"))}</span><h1>${escapeHtml(label)}</h1><p>${escapeHtml(T(site.lang, 'allGroup'))} «${escapeHtml(label)}».</p></section><section class="shell section"><div class="articles-grid">${cards || `<p>${escapeHtml(T(site.lang, 'noMaterials'))}</p>`}</div></section>`;
  return { status: 200, html: layout(site, label, body, 'group', { path: `/group/${encodeURIComponent(groupSlug)}`, title: `${label} · ${site.brand}` }) };
}

function renderTopic(site, topicSlug) {
  const wanted = String(topicSlug || '').toLocaleLowerCase('ru').replace(/-/g, ' ');
  const groups = site.groups || site.navSections || site.topics;
  const label = groups.find((g) => (g.id || g.slug || g.title) === topicSlug)?.label || wanted;
  const cards = (site.publishedArticles || []).map((article) => `<article class="article-card"><a class="card-art-link" href="/article/${encodeURIComponent(article.slug)}"><img class="card-image" loading="lazy" src="${escapeHtml(article.image)}" alt="${escapeHtml(article.imageAlt || article.title)}"></a><div class="article-meta"><span class="meta-icon">${site.theme === 'home' ? icon('leaf') : icon('signal')}</span>${escapeHtml(article.categoryLabel || article.category || site.category)}</div><h3><a href="/article/${encodeURIComponent(article.slug)}">${escapeHtml(article.title)}</a></h3><p>${escapeHtml(article.excerpt)}</p><a class="read-link" href="/article/${encodeURIComponent(article.slug)}">${escapeHtml(T(site.lang, 'read'))} ${icon('arrow')}</a></article>`).join('');
  const body = `<section class="shell inner-hero"><span class="eyebrow">${escapeHtml(T(site.lang, "topic"))}</span><h1>${escapeHtml(label)}</h1><p>${escapeHtml(T(site.lang, 'allTopic'))}</p></section><section class="shell section"><div class="articles-grid">${cards}</div></section>`;
  return { status: 200, html: layout(site, label, body, 'topic', { path: `/topic/${encodeURIComponent(topicSlug)}`, title: `${label} · ${site.brand}` }) };
}

const I18N = {
  ru: {
    home: 'Главная', editor: 'Редакция', readingTime: '', backToCatalog: 'Вернуться ко всем материалам',
    relatedTitle: 'Смотреть также', inThisArticle: 'В этом материале', tags: 'Теги',
    editorialApproach: 'О редакционном подходе', important: 'Важно помнить', note: 'Обратите внимание',
    readMore: 'Читать материал', read: 'Читать', notFound: 'Такой страницы нет', notFoundHint: 'Возможно, материал переехал или ссылка опечаталась',
    toHome: 'На главную', materials: 'Все материалы', group: 'Группа статей', allGroup: 'Все материалы группы',
    noMaterials: 'Материалов в этой группе пока нет.', topic: 'Тема', allTopic: 'Все материалы редакции по этой теме.',
    tag: 'Тег', noTagMaterials: 'Материалов с этим тегом пока нет.', catalog: 'Все материалы',
    reactions: { like: '👍', dislike: '👎' }, views: 'Просмотры',
  },
  en: {
    home: 'Home', editor: 'Editorial', readingTime: '', backToCatalog: 'Back to all articles',
    relatedTitle: 'See also', inThisArticle: 'In this article', tags: 'Tags',
    editorialApproach: 'About editorial approach', important: 'Important to remember', note: 'Please note',
    readMore: 'Read article', read: 'Read', notFound: 'Page not found', notFoundHint: 'The material may have moved or the link is misspelled',
    toHome: 'Home', materials: 'All materials', group: 'Article group', allGroup: 'All materials in this group',
    noMaterials: 'No materials in this group yet.', topic: 'Topic', allTopic: 'All editorial materials on this topic.',
    tag: 'Tag', noTagMaterials: 'No materials with this tag yet.', catalog: 'All materials',
    reactions: { like: '👍', dislike: '👎' }, views: 'Views',
  },
};
function T(lang, key) {
  const dict = I18N[lang] || I18N.ru;
  const parts = key.split('.');
  let v = dict;
  for (const p of parts) { if (v && typeof v === 'object') v = v[p]; else { v = undefined; break; } }
  if (v === undefined) { const ru = I18N.ru; let r = ru; for (const p of parts) { if (r && typeof r === 'object') r = r[p]; else { r = undefined; break; } } return r !== undefined ? r : key; }
  return v;
}

function renderNotFound(site) {
  const body = `<section class="shell inner-hero"><span class="eyebrow">${escapeHtml(T(site.lang, 'notFound'))}</span><h1>${escapeHtml(T(site.lang, 'notFound'))}</h1><p>${escapeHtml(T(site.lang, 'notFoundHint'))}</p><p><a class="button" href="/">${escapeHtml(T(site.lang, 'toHome'))}${icon('arrow')}</a></p></section>`;
  return { status: 404, html: layout(site, T(site.lang, 'notFound'), body, '404', { path: '/404', title: T(site.lang, 'notFound') }) };
}

function readBody(req, limit = 64 * 1024) {
  return new Promise((resolve) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => { size += chunk.length; if (size > limit) { req.destroy(); resolve(''); } else chunks.push(chunk); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', () => resolve(''));
  });
}

function serveAssetFile(site, res, filePath) {
  fs.stat(filePath, (error, stat) => {
    if (error || !stat.isFile()) return sendText(res, 404, '${escapeHtml(T(site.lang, 'fileNotFound'))}');
    res.writeHead(200, { 'Content-Type': MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream', 'Content-Length': stat.size, 'Cache-Control': 'public, max-age=86400' });
    fs.createReadStream(filePath).pipe(res);
  });
}

function sendText(res, status, text, contentType = 'text/plain; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': contentType });
  res.end(text);
}

function minifyHtml(html) {
  return String(html || '').replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
}

function sendHtml(res, status, html) {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(minifyHtml(html));
}

function findSiteByHost(host) {
  return byHost.get(normalizeHost(host)) || defaultSite;
}

const SAPE_HASH = '44021b5e7e3fe0f5dcab2f99110b12bacb6f633c6f1d4fcb464ceb50d28d27af';
const sapeHtmlCache = new Map();

function fetchSapeHtml(site, req) {
  return new Promise((resolve) => {
    let settled = false;
    const done = (value) => { if (!settled) { settled = true; resolve(value); } };
    try {
      const query = req && req.url && req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
      const headers = { Host: site.host };
      if (req && req.headers && req.headers.cookie) headers.Cookie = req.headers.cookie;
      const client = http.request({ host: 'caddy', port: 80, path: `/${SAPE_HASH}/sape_render.php${query}`, method: 'GET', timeout: 8000, headers }, (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => done(Buffer.concat(chunks).toString('utf8')));
      });
      client.on('timeout', () => client.destroy(() => done('')));
      client.on('error', () => done(''));
      client.end();
    } catch { done(''); }
  });
}

async function injectSape(html, site, req) {
  if (!site || !site.sape || !site.sape.enabled || !site.host) return html;
  // Ссылки генерируются в HTML напрямую (без скриптов) по правилам Sape
  const linksHtml = sapeClient.getLinksHtml(site, undefined, { label: T(site.lang, 'usefulLinks') });
  if (!linksHtml) return html;
  return html.replace('</body>', `${linksHtml}</body>`);
}

function renderAdSlot(site, slot) { return ''; }

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    let pathname = decodeURIComponent(url.pathname);
    const host = normalizeHost(req.headers.host);
    const cookieHeader = String(req.headers.cookie || '');
    const cookieLangMatch = cookieHeader.match(/(?:^|;\\s*)lang=([^;]+)/);
    const cookieLang = cookieLangMatch ? decodeURIComponent(cookieLangMatch[1]) : '';
    const baseSite = findSiteByHost(host);
    const isCom = String(baseSite.domain || baseSite.host || '').toLowerCase().endsWith('.com');
    const SUPPORTED_LANGS = new Set(['en','zh','fr','de','ja','pt','es','ur','hi']);
    const defaultLang = isCom ? 'en' : 'ru';
    const LANGS = SUPPORTED_LANGS;
    let lang = defaultLang;
    // Cookie языка: применяем только если он совпадает с дефолтом сайта
    // или это явно выбранный пользователем язык (не ru/en, которые являются дефолтами).
    if (cookieLang && SUPPORTED_LANGS.has(cookieLang)) {
      const isExplicitChoice = !['ru', 'en'].includes(cookieLang);
      const matchesDefault = cookieLang === defaultLang;
      if (isExplicitChoice || matchesDefault) lang = cookieLang;
    }
    else if (isCom) {
      const al = String(req.headers['accept-language'] || '');
      const first = al.split(',')[0].trim().split(';')[0].toLowerCase().split('-')[0];
      if (SUPPORTED_LANGS.has(first)) lang = first;
    }
    const segs = pathname.split('/').filter(Boolean);
    if (segs.length && LANGS.has(segs[0].toLowerCase())) { lang = segs[0].toLowerCase(); pathname = '/' + segs.slice(1).join('/'); if (pathname === '/') pathname = '/'; }
    else if (lang !== defaultLang && SUPPORTED_LANGS.has(lang)) { res.writeHead(302, { Location: '/' + lang + (pathname === '/' ? '/' : pathname), 'Set-Cookie': 'lang=' + encodeURIComponent(lang) + '; Path=/; Max-Age=31536000; SameSite=Lax' }); return res.end(); }
    const site = Object.assign({}, baseSite, { lang });
    res.setHeader('Set-Cookie', 'lang=' + encodeURIComponent(lang) + '; Path=/; Max-Age=31536000; SameSite=Lax');

    if (pathname === '/api/react') {
      const slug = url.searchParams.get('slug') || '';
      const type = url.searchParams.get('type') || '';
      const st = reactArticle(site, slug, type);
      return sendText(res, 200, JSON.stringify(st), 'application/json; charset=utf-8');
    }

    if (pathname === '/healthz') return sendText(res, 200, 'ok');

    if (pathname === '/favicon.svg') {
      const candidates = [path.join(site.directory, 'favicon.svg'), path.join(site.directory, 'assets', 'favicon.svg')];
      const target = candidates.find((p) => fs.existsSync(p));
      if (!target) return sendText(res, 404, '${escapeHtml(T(site.lang, 'fileNotFound'))}');
      return serveAssetFile(site, res, target);
    }
    if (pathname.startsWith('/assets/')) {
      const relative = pathname.replace(/^\/+/, '');
      const target = path.resolve(site.directory, relative);
      const base = path.resolve(site.directory);
      if (target !== base && !target.startsWith(`${base}${path.sep}`)) return sendText(res, 404, '${escapeHtml(T(site.lang, 'fileNotFound'))}');
      return serveAssetFile(site, res, target);
    }

    if (pathname === '/robots.txt' || pathname === '/ads.txt') {
      const target = path.join(site.directory, pathname.slice(1));
      if (!fs.existsSync(target)) return sendText(res, 404, '${escapeHtml(T(site.lang, 'fileNotFound'))}');
      return serveAssetFile(site, res, target);
    }

    if (pathname === '/sitemap.xml' || pathname === '/sitemap-images.xml' || pathname === '/rss.xml') {
      const origin = site.canonicalUrl || `https://${site.host || 'localhost'}`;
      const xml = pathname === '/sitemap.xml'
        ? seo.buildSitemap(site, origin)
        : pathname === '/sitemap-images.xml'
          ? seo.buildImageSitemap(site, origin)
          : seo.buildRss(site, origin);
      return sendText(res, 200, xml, 'application/xml; charset=utf-8');
    }

    if (pathname === '/868f5a0e9fb6547') {
      return serveAssetFile(site, res, path.join(site.directory, '868f5a0e9fb6547'));
    }

    if (pathname === '/_sape/status') {
      const status = await sapeStatus(config.sape || {}, { force: req.method === 'POST' });
      return sendText(res, 200, JSON.stringify({ ok: Boolean(status.reachable), ...status }, null, 2), 'application/json; charset=utf-8');
    }

    if (pathname === '/') {
      const result = renderHome(site);
      return sendHtml(res, result.status, await injectSape(result.html, site, req));
    }

    if (pathname === '/catalog') {
      const page = url.searchParams.get('page') || '1';
      const result = renderCatalog(site, page);
      return sendHtml(res, result.status, await injectSape(result.html, site, req));
    }

    if (pathname.startsWith('/category/')) {
      const rest = pathname.slice('/category/'.length);
      const catSlug = rest.split('/')[0] || '';
      const page = url.searchParams.get('page') || '1';
      const topic = url.searchParams.get('topic') || '';
      const result = renderCategory(site, catSlug, page, topic);
      return sendHtml(res, result.status, await injectSape(result.html, site, req));
    }

    if (pathname.startsWith('/article/')) {
      const slug = pathname.slice('/article/'.length);
      recordView(site, slug);
      const article = (site.publishedArticles || []).find((a) => a.slug === slug);
      if (article) {
        const result = renderArticle(site, article);
        return sendHtml(res, result.status, await injectSape(result.html, site, req));
      }
    }

    if (pathname.startsWith('/tag/')) {
      const tag = pathname.slice('/tag/'.length);
      const articles = (site.publishedArticles || []).filter((a) => Array.isArray(a.tags) && a.tags.includes(tag));
      const cards = articles.map((article) => `<article class="article-card"><a class="card-art-link" href="/article/${encodeURIComponent(article.slug)}"><img class="card-image" loading="lazy" src="${escapeHtml(article.image)}" alt="${escapeHtml(article.imageAlt || article.title)}"></a><div class="article-meta">${escapeHtml(article.categoryLabel || article.category)}</div><h3><a href="/article/${encodeURIComponent(article.slug)}">${escapeHtml(article.title)}</a></h3><p>${escapeHtml(article.excerpt)}</p></article>`).join('');
      const body = `<section class="shell inner-hero"><span class="eyebrow">${escapeHtml(T(site.lang, "tag"))}</span><h1>#${escapeHtml(tag)}</h1></section><section class="shell section"><div class="articles-grid">${cards || '<p>${escapeHtml(T(site.lang, 'noTagMaterials'))}</p>'}</div></section>`;
      const result = { status: 200, html: layout(site, `#${tag}`, body, 'tag', { path: `/tag/${encodeURIComponent(tag)}`, title: `#${tag} · ${site.brand}` }) };
      return sendHtml(res, result.status, await injectSape(result.html, site, req));
    }

    if (pathname.startsWith('/group/')) {
      const slug = pathname.slice('/group/'.length);
      res.writeHead(301, { Location: `/category/${slug}` });
      return res.end();
    }
    if (pathname.startsWith('/topic/')) {
      const slug = pathname.slice('/topic/'.length);
      res.writeHead(301, { Location: `/category/${slug}` });
      return res.end();
    }

    const _legacyArticle = (site.publishedArticles || []).find((a) => a.slug === pathname.slice(1));
    if (_legacyArticle) {
      res.writeHead(301, { Location: `/article/${encodeURIComponent(_legacyArticle.slug)}` });
      return res.end();
    }

    const result = renderNotFound(site);
    return sendHtml(res, result.status, result.html);
  } catch (error) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(String(error.message || error));
  }
});

const port = Number(process.env.PORT || config.port || 3000);
server.listen(port, () => console.log(`Server listening on port ${port}`));

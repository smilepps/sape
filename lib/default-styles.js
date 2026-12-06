'use strict';

function cssString(site, home, extraCss) {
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
${extraCss || ''}`;
}

module.exports = { cssString };
#!/usr/bin/env node
/**
 * find-domains.js — подбор свободных коротких доменных имён для сайтов sape.
 *
 * Что делает:
 *   1. Даёт выбрать доменные зоны (интерактивно или флагом --zones).
 *   2. Для каждого сайта (по умолчанию — только для сайтов без домена в config.json)
 *      генерирует короткие имена по тематике: слаг, заголовок, бренд, темы, кластеры ключей.
 *   3. Проверяет занятость каждого имени в выбранных зонах (DNS + RDAP, без внешних зависимостей).
 *   4. Печатает отчёт: свободные короткие имена, отсортированные по длине.
 *
 * Запуск:
 *   node scripts/find-domains.js                       # выбор зон вручную, сайты без домена
 *   node scripts/find-domains.js --all                 # все сайты из config.json
 *   node scripts/find-domains.js --site avto-blog      # конкретный сайт
 *   node scripts/find-domains.js --zones ru,com --all  # без вопросов, зоны из флага
 *   node scripts/find-domains.js --all --json          # машинный вывод в stdout
 *   node scripts/find-domains.js --all --limit 20      # не больше 20 имён на сайт
 *   node scripts/find-domains.js --all --no-rdap       # только DNS (быстрее, менее точно)
 *
 * Ограничения: отсутствие DNS-записи не гарантирует, что домен свободен (он может быть
 * зарегистрирован без делегирования). Поэтому «свободно» = нет DNS + RDAP 404; «вероятно
 * свободно» = нет DNS, но RDAP не подтвердил. Перед покупкой проверяйте у регистратора.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const dns = require('node:dns').promises;
const https = require('node:https');
const readline = require('node:readline');

const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(ROOT, 'config.json');

// ---------- Зоны для выбора ----------

const ZONES = [
  { zone: 'ru',    title: 'Россия' },
  { zone: 'com',   title: 'коммерческий' },
  { zone: 'net',   title: 'сети' },
  { zone: 'org',   title: 'организации' },
  { zone: 'info',  title: 'информация' },
  { zone: 'online', title: 'онлайн' },
  { zone: 'site',  title: 'сайт' },
  { zone: 'pro',   title: 'профессионалы' },
  { zone: 'biz',   title: 'бизнес' },
  { zone: 'dev',   title: 'разработка' },
  { zone: 'app',   title: 'приложения' },
  { zone: 'xyz',   title: 'универсальная' },
  { zone: 'store', title: 'магазин' },
  { zone: 'blog',  title: 'блог' },
  { zone: 'tech',  title: 'технологии' },
  { zone: 'cloud', title: 'облако' },
  { zone: 'life',  title: 'жизнь' },
  { zone: 'world', title: 'мир' },
  { zone: 'one',   title: 'один' },
  { zone: 'fun',   title: 'развлечения' },
];

const ZONE_SET = new Set(ZONES.map((entry) => entry.zone));

// ---------- Аргументы командной строки ----------

function parseArgs(argv) {
  const out = { all: false, site: '', zones: '', json: false, limit: 30, noRdap: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--all') out.all = true;
    else if (arg === '--json') out.json = true;
    else if (arg === '--no-rdap') out.noRdap = true;
    else if (arg === '--help' || arg === '-h') out.help = true;
    else if (arg === '--site') out.site = argv[++i] || '';
    else if (arg === '--zones') out.zones = argv[++i] || '';
    else if (arg === '--limit') out.limit = Math.max(1, Number(argv[++i]) || 30);
  }
  out.zones = out.zones.split(',').map((z) => z.trim().toLowerCase()).filter(Boolean);
  return out;
}

const HELP = `Подбор свободных коротких доменов для сайтов sape.

Использование:
  node scripts/find-domains.js [флаги]

Флаги:
  --all              брать все сайты из config.json (по умолчанию — только без домена)
  --site <slug>      обработать один сайт (например avto-blog)
  --zones ru,com     задать зоны без интерактивного выбора
  --limit N          максимум имён на сайт (по умолчанию 30)
  --no-rdap          проверять только DNS (быстрее, менее точно)
  --json             вывести результат в JSON
  --help             эта справка
`;

// ---------- Загрузка сайтов ----------

function loadConfig() {
  try {
    return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  } catch (error) {
    throw new Error(`Не читается config.json: ${error.message}`);
  }
}

function siteHasNoDomain(entry) {
  return !entry || typeof entry.host !== 'string' || entry.host.trim() === '';
}

function loadSiteManifest(directory) {
  const file = path.join(ROOT, directory, 'site.json');
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return {};
  }
}

function loadClusters(slug) {
  if (!slug || !/^[a-z0-9-]+$/.test(slug)) return [];
  const file = path.join(ROOT, 'data', 'keywords', `${slug}.json`);
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    return Array.isArray(data.keywords) ? data.keywords.map((k) => k.cluster).filter(Boolean) : [];
  } catch {
    return [];
  }
}

// ---------- Транслитерация и токены ----------

const TRANSLIT = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z',
  и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
  с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch',
  ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

const STOPWORDS = new Set([
  'and', 'the', 'for', 'with', 'without', 'your', 'you', 'how', 'what', 'guide',
  'help', 'services', 'service', 'online', 'home', 'blog', 'journal', 'review',
  'reviews', 'best', 'top', 'new', 'all', 'one', 'two', 'vse', 'как', 'что',
  'для', 'без', 'или', 'and', 'the', 'на', 'из', 'от', 'до', 'по', 'за',
]);

function transliterate(text) {
  let out = '';
  for (const ch of String(text).toLowerCase()) {
    if (TRANSLIT[ch] !== undefined) out += TRANSLIT[ch];
    else if (/[a-z0-9]/.test(ch)) out += ch;
    else out += ' ';
  }
  return out;
}

function tokenize(text, limit = 8) {
  const words = transliterate(text)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && w.length <= 12 && !STOPWORDS.has(w));
  return [...new Set(words)].slice(0, limit);
}

// ---------- Генерация имён ----------

const SUFFIXES = ['hub', 'lab', 'pro', 'go', 'my', '365', '24', 'x', 'iq', 'ly', 'io', 'app', 'web', 'net'];
const PREFIXES = ['my', 'go', 'get', 'one', 'max', 'pro', 'smart', 'easy', 'quick', 'hi'];

function buildCandidates(site, manifest, clusters, limit) {
  const slug = manifest.slug || site.slug || '';
  const baseTokens = new Set();

  for (const token of slug.split('-')) if (token.length >= 3) baseTokens.add(token);
  tokenize(manifest.title || '', 6).forEach((t) => baseTokens.add(t));
  tokenize(manifest.brand || '', 4).forEach((t) => baseTokens.add(t));
  (manifest.topics || []).slice(0, 4).forEach((topic) => tokenize(topic, 2).forEach((t) => baseTokens.add(t)));
  clusters.slice(0, 3).forEach((cluster) => tokenize(cluster, 2).forEach((t) => baseTokens.add(t)));

  const tokens = [...baseTokens].filter((t) => t.length >= 3 && t.length <= 12);
  const candidates = new Set();

  const push = (name) => {
    const clean = String(name).toLowerCase().replace(/[^a-z0-9-]/g, '').replace(/(^-|-$)/g, '');
    if (clean.length >= 3 && clean.length <= 15) candidates.add(clean);
  };

  for (const token of tokens) {
    push(token);
    for (const suffix of SUFFIXES) push(token + suffix);
    for (const prefix of PREFIXES) push(prefix + token);
  }
  for (let i = 0; i < tokens.length; i++) {
    for (let j = 0; j < tokens.length; j++) {
      if (i === j) continue;
      push(tokens[i] + tokens[j]);
    }
  }

  return [...candidates]
    .sort((a, b) => a.length - b.length || a.localeCompare(b))
    .slice(0, limit);
}

// ---------- Проверка занятости ----------

function resolveDns(name) {
  return Promise.race([
    dns.resolve4(name).then((addresses) => ({ resolves: true, addresses })),
    dns.resolve6(name).then((addresses) => ({ resolves: true, addresses })).catch(() => null),
  ]).then((result) => result || { resolves: false });
}

function httpGet(url, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 5) return reject(new Error('too many redirects'));
    let request;
    try { request = https.get(url, { headers: { 'User-Agent': 'sape-domain-finder/1.0', Accept: 'application/rdap+json, application/json' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        const next = new URL(res.headers.location, url).toString();
        return resolve(httpGet(next, redirects + 1));
      }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode || 0 }));
    }); } catch (error) { return reject(error); }
    request.on('error', reject);
    request.setTimeout(8000, () => request.destroy(new Error('rdap timeout')));
  });
}

async function checkName(name, zone, useRdap) {
  const domain = `${name}.${zone}`;
  let dnsResolves = false;
  try {
    const result = await resolveDns(domain);
    dnsResolves = Boolean(result.resolves);
  } catch {
    dnsResolves = false;
  }
  if (dnsResolves) return { domain, status: 'taken', reason: 'есть DNS' };

  if (!useRdap) return { domain, status: 'likely-free', reason: 'нет DNS (RDAP выключен)' };

  try {
    const res = await httpGet(`https://rdap.org/domain/${domain}`);
    if (res.status === 404) return { domain, status: 'free', reason: 'нет DNS + RDAP 404' };
    if (res.status === 200) return { domain, status: 'taken', reason: 'RDAP: зарегистрирован' };
    return { domain, status: 'likely-free', reason: `нет DNS, RDAP ${res.status}` };
  } catch {
    return { domain, status: 'likely-free', reason: 'нет DNS, RDAP недоступен' };
  }
}

// ---------- Интерактивный выбор зон ----------

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => rl.question(question, (answer) => { rl.close(); resolve(answer.trim()); }));
}

async function chooseZones(flagZones) {
  if (flagZones.length) {
    const unknown = flagZones.filter((z) => !ZONE_SET.has(z));
    if (unknown.length) throw new Error(`Неизвестные зоны: ${unknown.join(', ')}. Доступны: ${[...ZONE_SET].join(', ')}`);
    return flagZones;
  }
  if (!process.stdin.isTTY) {
    throw new Error('Нет интерактивного ввода. Укажите зоны флагом --zones ru,com');
  }

  console.log('\nВыберите доменные зоны (через запятую, Enter — все, 0 — отмена):');
  ZONES.forEach((entry, i) => console.log(`  ${String(i + 1).padStart(2)}. ${entry.zone.padEnd(6)} — ${entry.title}`));
  const answer = await ask('\nНомера/зоны > ');
  if (answer === '0' || answer.toLowerCase() === 'q') return [];
  if (!answer || answer.toLowerCase() === 'all' || answer.toLowerCase() === 'все') return ZONES.map((z) => z.zone);

  const picked = [];
  for (const part of answer.split(/[,\s]+/).filter(Boolean)) {
    if (/^\d+$/.test(part)) {
      const entry = ZONES[Number(part) - 1];
      if (entry) picked.push(entry.zone);
    } else if (ZONE_SET.has(part.toLowerCase())) {
      picked.push(part.toLowerCase());
    }
  }
  const unique = [...new Set(picked)];
  if (!unique.length) throw new Error('Не выбрано ни одной зоны.');
  return unique;
}

// ---------- Основной сценарий ----------

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) { process.stdout.write(HELP); return; }

  const config = loadConfig();
  const allSites = Array.isArray(config.sites) ? config.sites : [];

  let targets;
  if (args.site) {
    targets = allSites.filter((entry) => entry.directory && entry.directory.split('/').pop() === args.site);
    if (!targets.length) throw new Error(`Сайт "${args.site}" не найден в config.json.`);
  } else if (args.all) {
    targets = allSites;
  } else {
    targets = allSites.filter(siteHasNoDomain);
    if (!targets.length) {
      console.log('В config.json нет сайтов без домена. Чтобы подобрать имена для всех сайтов, запустите с --all.');
      return;
    }
  }

  const zones = await chooseZones(args.zones);
  if (!zones.length) { console.log('Отмена: зоны не выбраны.'); return; }

  const useRdap = !args.noRdap;
  const report = [];

  for (const entry of targets) {
    const slug = entry.directory ? entry.directory.split('/').pop() : (entry.slug || '');
    const manifest = loadSiteManifest(entry.directory || '');
    const clusters = loadClusters(manifest.slug || slug);
    const names = buildCandidates(entry, manifest, clusters, args.limit);
    const checks = [];
    for (const name of names) {
      for (const zone of zones) {
        checks.push(await checkName(name, zone, useRdap));
      }
    }
    const free = checks
      .filter((c) => c.status === 'free' || c.status === 'likely-free')
      .sort((a, b) => a.domain.length - b.domain.length || a.domain.localeCompare(b.domain));
    report.push({ slug, title: manifest.title || slug, zones, names: names.length, free });
  }

  if (args.json) {
    process.stdout.write(JSON.stringify(report, null, 2) + '\n');
    return;
  }

  for (const item of report) {
    console.log(`\n=== ${item.title} (${item.slug}) — проверено ${item.names} имён × ${item.zones.length} зон ===`);
    const solid = item.free.filter((c) => c.status === 'free');
    const likely = item.free.filter((c) => c.status === 'likely-free');
    if (!item.free.length) { console.log('  Свободных коротких имён не найдено.'); continue; }
    if (solid.length) {
      console.log('  Свободно (DNS + RDAP):');
      solid.forEach((c) => console.log(`    ${c.domain}`));
    }
    if (likely.length) {
      console.log('  Вероятно свободно (нет DNS, проверьте у регистратора):');
      likely.slice(0, 20).forEach((c) => console.log(`    ${c.domain}  — ${c.reason}`));
    }
  }
  console.log('\nГотово. Перед покупкой проверьте домен у регистратора.');
}

main().catch((error) => {
  console.error(`Ошибка: ${error.message}`);
  process.exitCode = 1;
});
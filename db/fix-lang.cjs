const fs = require('fs');

function matchBraces(text, openIdx) {
  let depth = 0;
  let inStr = null;
  for (let i = openIdx; i < text.length; i++) {
    const c = text[i];
    if (inStr) {
      if (c === '\\') { i++; continue; }
      if (c === inStr) inStr = null;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') { inStr = c; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return i; }
  }
  return -1;
}

function extractRuInner(objText) {
  const m = /\bru:\s*\{/.exec(objText);
  if (!m) throw new Error('no ru block');
  const open = objText.indexOf('{', m.index);
  const close = matchBraces(objText, open);
  if (close === -1) throw new Error('unbalanced ru block');
  let inner = objText.slice(open + 1, close);
  inner = inner.split('\n').map((l) => (l.startsWith('  ') ? l.slice(2) : l)).join('\n');
  return inner.trim();
}

function processFile(path, varName, extra) {
  let t = fs.readFileSync(path, 'utf8');
  const before = t;
  t = t.replace(/^const lang = computed\(\(\) => site\.value\?\.lang \|\| 'en'\)\r?\n/m, '');
  const declRe = new RegExp('const ' + varName + ' = \\{');
  const dm = declRe.exec(t);
  if (!dm) throw new Error(path + ': no ' + varName);
  const openBrace = t.indexOf('{', dm.index);
  const closeBrace = matchBraces(t, openBrace);
  if (closeBrace === -1) throw new Error(path + ': unbalanced ' + varName);
  const ruInner = extractRuInner(t.slice(openBrace + 1, closeBrace));
  t = t.slice(0, openBrace + 1) + '\n' + ruInner + '\n' + t.slice(closeBrace);
  t = t.replace(
    'computed(() => ' + varName + '[lang.value] || ' + varName + '.en)',
    'computed(() => ' + varName + ')',
  );
  if (extra) t = extra(t);
  if (t === before) throw new Error(path + ': unchanged');
  fs.writeFileSync(path, t);
  console.log('OK ' + path);
}

function indexExtra(t) {
  t = t.replace(
    /title: ru \? '([^']+)' : '[^']*', text: ru \? '([^']+)' : '[^']*'/g,
    "title: '$1', text: '$2'",
  );
  t = t.replace(/^  const ru = lang\.value === 'ru'\r?\n/m, '');
  return t;
}

const homes = ['avto', 'bio', 'bio-localhost', 'default', 'diy', 'hosting', 'interior', 'real-estate', 'remont', 'stroy', 'tech', 'travel'];
processFile('C:/ml/sape/pages/index.vue', 'UI', indexExtra);
processFile('C:/ml/sape/pages/category/[slug].vue', 'UI', null);
for (const topic of homes) {
  const file = topic === 'bio' || topic === 'bio-localhost'
    ? `C:/ml/sape/components/topic/${topic}/BioHome.vue`
    : null;
  if (file) {
    processFile(file, 'COPY', null);
  }
}
const simpleHomes = {
  avto: 'AvtoHome', default: 'DefaultHome', diy: 'DiyHome', hosting: 'HostingHome',
  interior: 'InteriorHome', 'real-estate': 'RealEstateHome', remont: 'RemontHome',
  stroy: 'StroyHome', tech: 'TechHome', travel: 'TravelHome',
};
for (const [topic, comp] of Object.entries(simpleHomes)) {
  processFile(`C:/ml/sape/components/topic/${topic}/${comp}.vue`, 'COPY', null);
}
console.log('DONE');

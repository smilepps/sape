/**
 * Добавляет блок тёмной темы в каждый site-CSS (public/styles/sites/*.css),
 * если его ещё нет. Светлые токены заданы с !important, поэтому тёмный
 * блок uses body.dark-селектор (выше специфичность) + !important.
 * Тёмный акцент выводится из светлого: HSL, L→68%, S→45%.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const DIR = 'C:/ml/sape/public/styles/sites'

function hexToHsl(hex) {
  const m = hex.replace('#', '')
  const r = parseInt(m.slice(0, 2), 16) / 255
  const g = parseInt(m.slice(2, 4), 16) / 255
  const b = parseInt(m.slice(4, 6), 16) / 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  let h = 0, s = 0
  const l = (max + min) / 2
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break
      case g: h = (b - r) / d + 2; break
      default: h = (r - g) / d + 4
    }
    h *= 60
  }
  return { h, s, l }
}

function hslToHex(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  let r = 0, g = 0, b = 0
  if (h < 60) { r = c; g = x } else if (h < 120) { r = x; g = c }
  else if (h < 180) { g = c; b = x } else if (h < 240) { g = x; b = c }
  else if (h < 300) { r = x; b = c } else { r = c; b = x }
  const to = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')
  return `#${to(r)}${to(g)}${to(b)}`
}

const files = readdirSync(DIR).filter((f) => f.endsWith('.css'))
let fixed = 0, skipped = 0
for (const f of files) {
  const path = join(DIR, f)
  const css = readFileSync(path, 'utf8')
  if (css.includes('body.dark')) { skipped++; console.log(`SKIP (already dark): ${f}`); continue }
  const wm = css.match(/\.site-wrapper\.(site-[a-z0-9-]+)\s*\{/)
  if (!wm) { skipped++; console.log(`SKIP (no wrapper): ${f}`); continue }
  const wrapper = wm[1]
  const am = css.match(/--site-accent:\s*(#[0-9a-fA-F]{6})/)
  const accent = am ? am[1] : '#6366f1'
  const { h } = hexToHsl(accent)
  const darkAccent = hslToHex(h, 0.45, 0.68)
  const darkSoft = hslToHex(h, 0.25, 0.16)

  const block = `
/* ===== dark mode (auto-generated) ===== */
body.dark .${wrapper} {
  --ds-accent: ${darkAccent} !important;
  --ds-accent-soft: ${darkSoft} !important;
  --ds-bg: #12141a !important;
  --ds-paper: #191c23 !important;
  --ds-ink: #e8eaf0 !important;
  --ds-muted: #9aa1ad !important;
  --ds-line: rgba(232,234,240,.16) !important;
  background: #12141a;
  color: #e8eaf0;
}
body.dark .${wrapper} .article-card,
body.dark .${wrapper} .feature-card,
body.dark .${wrapper} .topic-card { background: #191c23; border-color: rgba(232,234,240,.16); }
body.dark .${wrapper} a { color: ${darkAccent}; }
body.dark .${wrapper} .site-header { background: #12141a; border-color: rgba(232,234,240,.16); }
`
  writeFileSync(path, css.replace(/\s*$/, '') + '\n' + block, 'utf8')
  fixed++
  console.log(`FIXED: ${f} (accent ${accent} -> ${darkAccent})`)
}
console.log(`\nDone: fixed=${fixed}, skipped=${skipped}`)
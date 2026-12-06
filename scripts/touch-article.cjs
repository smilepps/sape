#!/usr/bin/env node
/**
 * Update only article.dateModified after a real article edit.
 * Usage:
 *   node scripts/touch-article.js <path-to-article.json> [YYYY-MM-DD]
 *   node scripts/touch-article.js <site-domain> <slug> [YYYY-MM-DD]
 */
const fs = require('node:fs')
const path = require('node:path')

const root = path.resolve(__dirname, '..')

function today() {
  const d = new Date()
  const yyyy = String(d.getFullYear())
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

function isDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
}

function resolveArticlePath(args) {
  if (!args.length) return null
  if (args[0].endsWith('.json')) return path.resolve(root, args[0])
  const [domain, slug] = args
  if (!domain || !slug) return null
  return path.join(root, 'content', 'sites', domain, 'articles', `${slug}.json`)
}

const args = process.argv.slice(2)
const dateArg = args.find(isDate)
const pathArgs = args.filter((arg) => arg !== dateArg)
const articlePath = resolveArticlePath(pathArgs)
const dateModified = dateArg || today()

if (!articlePath || !isDate(dateModified)) {
  console.error('Usage: node scripts/touch-article.js <article.json|site slug> [YYYY-MM-DD]')
  process.exit(1)
}

const article = JSON.parse(fs.readFileSync(articlePath, 'utf8'))
article.dateModified = dateModified
fs.writeFileSync(articlePath, JSON.stringify(article, null, 2) + '\n', 'utf8')
console.log(`${path.relative(root, articlePath)}: dateModified=${dateModified}`)

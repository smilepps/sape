/**
 * Слияние дублей сайтов в PostgreSQL (зеркалит файловый merge-and-rename.mjs).
 *  - конфликты slug выжившего → суффикс -alt (как в файлах);
 *  - review-bio-cell-replacement (шаблон на каждом сайте) у дубля удаляется;
 *  - затем строка сайта-дубля удаляется (ON DELETE CASCADE).
 * Запуск: node scripts/db-merge-duplicates.mjs [--dry]
 */
import pg from 'pg'

const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://sape:sape@127.0.0.1:5433/sape'
const DRY = process.argv.includes('--dry')
const client = new pg.Client({ connectionString: DATABASE_URL })
await client.connect()

const q = async (sql, params) => (await client.query(sql, params)).rows
const run = async (sql, params) => {
  if (DRY) { console.log(`[dry] ${sql} ${JSON.stringify(params || [])}`); return }
  await client.query(sql, params)
}

const PAIRS = [
  ['web-hosting.ru', 'cloud-hosting.com'],
  ['real-estate-rent.com', 'nedvizhimost-gid.ru'],
  ['remont-kvartir.ru', 'home-repair.com'],
  ['stroy-materialy.ru', 'building-supplies.com'],
  ['puti-putevki.ru', 'travel-guide.com'],
]
const TEMPLATE_SLUG = 'review-bio-cell-replacement'

const sites = await q('SELECT id, host FROM sites')
const idByHost = new Map(sites.map((s) => [s.host, s.id]))

for (const [dup, surv] of PAIRS) {
  const dupId = idByHost.get(dup), survId = idByHost.get(surv)
  if (!dupId || !survId) { console.log(`${dup}/${surv}: НЕТ строки сайта — пропуск`); continue }

  const survSlugs = new Set((await q('SELECT slug FROM article_publications WHERE site_id = $1', [survId])).map((p) => p.slug))
  const dupPubs = await q('SELECT slug FROM article_publications WHERE site_id = $1 ORDER BY slug', [dupId])

  let moved = 0, renamed = 0, dropped = 0
  for (const { slug } of dupPubs) {
    if (slug === TEMPLATE_SLUG) {
      // у выжившего уже есть свой экземпляр шаблона — дубль не нужен
      await run('DELETE FROM article_publications WHERE site_id = $1 AND slug = $2', [dupId, slug])
      dropped++
      console.log(`  ${dup}: ${slug} — пропуск (шаблон уже у выжившего)`)
      continue
    }
    let target = slug
    if (survSlugs.has(slug)) {
      let alt = `${slug}-alt`
      let n = 2
      while (survSlugs.has(alt)) alt = `${slug}-alt${n++}`
      target = alt
      renamed++
      console.log(`  ${dup}: конфликт "${slug}" → "${alt}"`)
    }
    await run('UPDATE article_publications SET site_id = $1, slug = $2 WHERE site_id = $3 AND slug = $4', [survId, target, dupId, slug])
    survSlugs.add(target)
    moved++
  }

  await run('DELETE FROM sites WHERE id = $1', [dupId])
  console.log(`${dup} → ${surv}: перенесено ${moved} (переименовано ${renamed}, пропущено ${dropped}), сайт-дубль удалён`)
}

// Итоги
console.log('=== после слияния ===')
const after = await q(`
  SELECT s.host, count(p.slug)::int AS n
  FROM sites s LEFT JOIN article_publications p ON p.site_id = s.id
  GROUP BY s.host ORDER BY s.host`)
let total = 0
for (const r of after) { total += r.n; console.log(`${r.host}: ${r.n}`) }
console.log(`сайтов: ${after.length}, публикаций: ${total}`)

await client.end()

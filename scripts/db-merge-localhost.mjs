/**
 * Слияние dev-сайта 'localhost' (пустой контент-каталог, 13 уникальных статей)
 * в bio.localhost, затем удаление сайта-дубля. Запуск: node scripts/db-merge-localhost.mjs
 */
import pg from 'pg'

const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://sape:sape@127.0.0.1:5433/sape'
const client = new pg.Client({ connectionString: DATABASE_URL })
await client.connect()

const q = async (sql, params) => (await client.query(sql, params)).rows

const [src] = await q("SELECT id FROM sites WHERE host = 'localhost'")
const [dst] = await q("SELECT id FROM sites WHERE host = 'bio.localhost'")
if (!src || !dst) { console.log('сайт не найден'); process.exit(1) }

const dstSlugs = new Set((await q('SELECT slug FROM article_publications WHERE site_id = $1', [dst.id])).map((p) => p.slug))
const pubs = await q('SELECT slug FROM article_publications WHERE site_id = $1 ORDER BY slug', [src.id])

let moved = 0, renamed = 0, dropped = 0
for (const { slug } of pubs) {
  if (slug === 'review-bio-cell-replacement') {
    await client.query('DELETE FROM article_publications WHERE site_id = $1 AND slug = $2', [src.id, slug])
    dropped++
    continue
  }
  let target = slug
  if (dstSlugs.has(slug)) {
    let alt = `${slug}-alt`
    let n = 2
    while (dstSlugs.has(alt)) alt = `${slug}-alt${n++}`
    console.log(`  конфликт "${slug}" → "${alt}"`)
    target = alt
    renamed++
  }
  await client.query('UPDATE article_publications SET site_id = $1, slug = $2 WHERE site_id = $3 AND slug = $4', [dst.id, target, src.id, slug])
  dstSlugs.add(target)
  moved++
}

await client.query('DELETE FROM sites WHERE id = $1', [src.id])
console.log(`localhost → bio.localhost: перенесено ${moved} (переименовано ${renamed}, пропущено ${dropped}), сайт удалён`)

const after = await q(`SELECT s.host, count(p.slug)::int AS n FROM sites s LEFT JOIN article_publications p ON p.site_id = s.id GROUP BY s.host ORDER BY s.host`)
let total = 0
for (const r of after) { total += r.n; console.log(`${r.host}: ${r.n}`) }
console.log(`сайтов: ${after.length}, публикаций: ${total}`)
await client.end()

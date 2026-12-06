import pg from 'pg'

const { Pool } = pg

declare global {
  // eslint-disable-next-line no-var
  var __sapeDbPool: pg.Pool | undefined
}

function pool(): pg.Pool {
  if (!globalThis.__sapeDbPool) {
    globalThis.__sapeDbPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    })
  }
  return globalThis.__sapeDbPool
}

export function dbQuery<T = any>(text: string, params?: any[]): Promise<T> {
  return pool().query(text, params).then((r) => r.rows as T)
}

export async function dbQueryOne<T = any>(text: string, params?: any[]): Promise<T | null> {
  const rows = await dbQuery<T[]>(text, params)
  return rows.length ? rows[0] : null
}
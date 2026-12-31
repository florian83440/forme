import { readdir, readFile } from 'node:fs/promises'
import { setTimeout as wait } from 'node:timers/promises'
import pg from 'pg'

export type Database = pg.Pool
export type Transaction = pg.PoolClient

const MIGRATIONS_URL = new URL('../migrations/', import.meta.url)
const MIGRATION_LOCK_ID = 7_346_201
const CONNECTION_ATTEMPTS = 10
const RETRY_DELAY_MS = 2_000

// bigint : les révisions et les dates en ms restent très loin de la limite des nombres JavaScript.
pg.types.setTypeParser(pg.types.builtins.INT8, Number)

export function createDatabase(databaseUrl: string): Database {
  return new pg.Pool({ connectionString: databaseUrl, max: 5, connectionTimeoutMillis: 5_000 })
}

export async function runInTransaction<Result>(
  database: Database,
  work: (transaction: Transaction) => Promise<Result>,
): Promise<Result> {
  const client = await database.connect()
  try {
    await client.query('BEGIN')
    const result = await work(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

/** Au démarrage, la base peut mettre quelques secondes à répondre. */
export async function waitForDatabase(database: Database): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      await database.query('SELECT 1')
      return
    } catch (error) {
      if (attempt === CONNECTION_ATTEMPTS) throw error
      await wait(RETRY_DELAY_MS)
    }
  }
}

export async function migrate(database: Database): Promise<void> {
  const files = (await readdir(MIGRATIONS_URL)).filter((file) => file.endsWith('.sql')).sort()
  await runInTransaction(database, async (transaction) => {
    // Pendant un déploiement, deux conteneurs peuvent démarrer en même temps.
    await transaction.query('SELECT pg_advisory_xact_lock($1)', [MIGRATION_LOCK_ID])
    await transaction.query(
      'CREATE TABLE IF NOT EXISTS migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())',
    )
    const applied = await transaction.query<{ name: string }>('SELECT name FROM migrations')
    const appliedNames = new Set(applied.rows.map((row) => row.name))
    for (const file of files) {
      if (appliedNames.has(file)) continue
      await transaction.query(await readFile(new URL(file, MIGRATIONS_URL), 'utf8'))
      await transaction.query('INSERT INTO migrations (name) VALUES ($1)', [file])
    }
  })
}

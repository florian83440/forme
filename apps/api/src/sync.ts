import type { Change, SyncResponse } from '@forme/shared'
import { runInTransaction, type Database } from './database.ts'

const PAGE_SIZE = 2_000
/** Des dizaines d'années de saisie : seul un abus de l'inscription libre l'atteint. */
export const MAX_RECORDS_PER_ACCOUNT = 100_000

export class AccountFullError extends Error {
  constructor() {
    super('Ton compte a atteint sa limite de données.')
  }
}

/**
 * Enregistre les changements d'un appareil, puis renvoie ceux qu'il ne connaît pas.
 * Pour une même donnée, la modification la plus récente gagne.
 */
export async function synchronize(
  database: Database,
  accountId: string,
  cursor: number,
  changes: Change[],
): Promise<SyncResponse> {
  return runInTransaction(database, async (transaction) => {
    // Le verrou sur le compte range les synchronisations l'une après l'autre :
    // aucune révision ne peut apparaître derrière un curseur déjà envoyé.
    const { rows } = await transaction.query<{ revision: number }>(
      'SELECT revision FROM accounts WHERE id = $1 FOR UPDATE',
      [accountId],
    )
    const account = rows[0]
    if (!account) throw new Error('Compte introuvable')

    let revision = account.revision
    // Curseur en avance : la base a été restaurée, l'appareil doit tout relire.
    const readFrom = cursor > revision ? 0 : cursor
    const now = Date.now()

    for (const change of changes) {
      const { rowCount } = await transaction.query(
        `INSERT INTO records (account_id, type, id, data, updated_at, revision)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (account_id, type, id) DO UPDATE
         SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at, revision = EXCLUDED.revision
         WHERE records.updated_at <= EXCLUDED.updated_at`,
        [
          accountId,
          change.type,
          change.id,
          change.data === null ? null : JSON.stringify(change.data),
          // Une horloge en avance ne doit pas bloquer les modifications suivantes.
          Math.min(change.updatedAt, now),
          revision + 1,
        ],
      )
      if (rowCount) revision++
    }
    if (revision !== account.revision) {
      const { rowCount } = await transaction.query(
        'SELECT 1 FROM records WHERE account_id = $1 OFFSET $2 LIMIT 1',
        [accountId, MAX_RECORDS_PER_ACCOUNT],
      )
      if (rowCount) throw new AccountFullError()
      await transaction.query('UPDATE accounts SET revision = $2 WHERE id = $1', [
        accountId,
        revision,
      ])
    }

    const page = await transaction.query<Change & { revision: number }>(
      `SELECT type, id, data, updated_at AS "updatedAt", revision FROM records
       WHERE account_id = $1 AND revision > $2 ORDER BY revision LIMIT $3`,
      [accountId, readFrom, PAGE_SIZE + 1],
    )
    const hasMore = page.rows.length > PAGE_SIZE
    const sent = page.rows.slice(0, PAGE_SIZE)
    return {
      cursor: hasMore ? sent[sent.length - 1]!.revision : revision,
      hasMore,
      changes: sent.map(({ type, id, data, updatedAt }) => ({ type, id, data, updatedAt })),
    }
  })
}

import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { hash, verify } from '@node-rs/argon2'
import type { Database } from './database.ts'

export interface Account {
  id: string
  name: string
}

export const LOGIN_DURATION_DAYS = 90
const TOKEN_BYTES = 32

const sha256 = (text: string) => createHash('sha256').update(text).digest()

export function isSameSecret(given: string, expected: string): boolean {
  return timingSafeEqual(sha256(given), sha256(expected))
}

// @node-rs/argon2 utilise Argon2id par défaut.
export const hashPassword = (password: string) => hash(password)

export async function hasAccount(database: Database): Promise<boolean> {
  const { rowCount } = await database.query('SELECT 1 FROM accounts LIMIT 1')
  return rowCount === 1
}

/** Renvoie null si un compte existe déjà. */
export async function createAccount(
  database: Database,
  name: string,
  password: string,
): Promise<Account | null> {
  const { rows } = await database.query<Account>(
    `INSERT INTO accounts (name, password_hash) VALUES ($1, $2)
     ON CONFLICT (is_only_account) DO NOTHING RETURNING id, name`,
    [name, await hashPassword(password)],
  )
  return rows[0] ?? null
}

export async function findAccountByPassword(
  database: Database,
  password: string,
): Promise<Account | null> {
  const { rows } = await database.query<Account & { password_hash: string }>(
    'SELECT id, name, password_hash FROM accounts LIMIT 1',
  )
  const account = rows[0]
  if (!account || !(await verify(account.password_hash, password))) return null
  return { id: account.id, name: account.name }
}

/** Change le mot de passe et ferme toutes les connexions ouvertes. */
export async function changePassword(
  database: Database,
  accountId: string,
  newPassword: string,
): Promise<void> {
  await database.query(
    `WITH closed AS (DELETE FROM login_sessions WHERE account_id = $1)
     UPDATE accounts SET password_hash = $2 WHERE id = $1`,
    [accountId, await hashPassword(newPassword)],
  )
}

export async function deleteAccount(database: Database, accountId: string): Promise<void> {
  await database.query('DELETE FROM accounts WHERE id = $1', [accountId])
}

export async function openLogin(database: Database, accountId: string): Promise<string> {
  const token = randomBytes(TOKEN_BYTES).toString('base64url')
  await database.query('DELETE FROM login_sessions WHERE expires_at < now()')
  await database.query(
    `INSERT INTO login_sessions (token_hash, account_id, expires_at)
     VALUES ($1, $2, now() + make_interval(days => $3))`,
    [sha256(token), accountId, LOGIN_DURATION_DAYS],
  )
  return token
}

export async function findAccountByToken(
  database: Database,
  token: string,
): Promise<Account | null> {
  const { rows } = await database.query<Account>(
    `SELECT accounts.id, accounts.name FROM login_sessions
     JOIN accounts ON accounts.id = login_sessions.account_id
     WHERE token_hash = $1 AND expires_at > now()`,
    [sha256(token)],
  )
  return rows[0] ?? null
}

export async function closeLogin(database: Database, token: string): Promise<void> {
  await database.query('DELETE FROM login_sessions WHERE token_hash = $1', [sha256(token)])
}

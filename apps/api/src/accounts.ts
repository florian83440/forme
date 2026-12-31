import { createHash, randomBytes } from 'node:crypto'
import type { Account } from '@forme/shared'
import { hash, verify } from '@node-rs/argon2'
import type { Database } from './database.ts'

export const LOGIN_DURATION_DAYS = 90
const TOKEN_BYTES = 32

const sha256 = (text: string) => createHash('sha256').update(text).digest()

// @node-rs/argon2 utilise Argon2id par défaut.
export const hashPassword = (password: string) => hash(password)

// Comparé quand l'e-mail est inconnu : la réponse prend le même temps que pour un compte réel.
const unknownAccountHash = hashPassword(randomBytes(TOKEN_BYTES).toString('base64url'))

/** Renvoie null si un compte utilise déjà cet e-mail. */
export async function createAccount(
  database: Database,
  { email, name, password }: { email: string; name: string; password: string },
): Promise<Account | null> {
  const { rows } = await database.query<Account>(
    `INSERT INTO accounts (email, name, password_hash) VALUES ($1, $2, $3)
     ON CONFLICT (email) DO NOTHING RETURNING id, name, email`,
    [email, name, await hashPassword(password)],
  )
  return rows[0] ?? null
}

export async function findAccountByLogin(
  database: Database,
  email: string,
  password: string,
): Promise<Account | null> {
  // Le compte créé avant les e-mails n'en a pas : son mot de passe suffit, et l'e-mail saisi devient le sien.
  const { rows } = await database.query<Account & { password_hash: string }>(
    `SELECT id, name, email, password_hash FROM accounts
     WHERE email = $1 OR email IS NULL ORDER BY email NULLS LAST LIMIT 1`,
    [email],
  )
  const account = rows[0]
  const isValid = await verify(account?.password_hash ?? (await unknownAccountHash), password)
  if (!account || !isValid) return null
  if (!account.email) {
    await database.query('UPDATE accounts SET email = $2 WHERE id = $1', [account.id, email])
  }
  return { id: account.id, name: account.name, email }
}

export async function isAccountPassword(
  database: Database,
  accountId: string,
  password: string,
): Promise<boolean> {
  const { rows } = await database.query<{ password_hash: string }>(
    'SELECT password_hash FROM accounts WHERE id = $1',
    [accountId],
  )
  return rows[0] !== undefined && verify(rows[0].password_hash, password)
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
    `SELECT accounts.id, accounts.name, accounts.email FROM login_sessions
     JOIN accounts ON accounts.id = login_sessions.account_id
     WHERE token_hash = $1 AND expires_at > now()`,
    [sha256(token)],
  )
  return rows[0] ?? null
}

export async function closeLogin(database: Database, token: string): Promise<void> {
  await database.query('DELETE FROM login_sessions WHERE token_hash = $1', [sha256(token)])
}

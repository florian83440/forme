import { createInterface } from 'node:readline/promises'
import { MIN_PASSWORD_LENGTH } from '@forme/shared'
import { changePassword } from './accounts.ts'
import { readConfig } from './config.ts'
import { createDatabase } from './database.ts'

/** Mot de passe oublié : à lancer dans le conteneur, voir DEPLOY.md. */
const database = createDatabase(readConfig().databaseUrl)
try {
  const { rows } = await database.query<{ id: string }>('SELECT id FROM accounts LIMIT 1')
  if (!rows[0]) throw new Error('Aucun compte : crée-le depuis l’app.')
  const terminal = createInterface({ input: process.stdin, output: process.stdout })
  const password = await terminal.question('Nouveau mot de passe : ')
  terminal.close()
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`Il faut au moins ${MIN_PASSWORD_LENGTH} caractères.`)
  }
  await changePassword(database, rows[0].id, password)
  console.info('Mot de passe changé. Tous les appareils sont déconnectés.')
} finally {
  await database.end()
}

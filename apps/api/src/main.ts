import { createApp } from './app.ts'
import { readConfig } from './config.ts'
import { createDatabase, migrate, waitForDatabase } from './database.ts'

const config = readConfig()
const database = createDatabase(config.databaseUrl)
// Une connexion inactive coupée par Postgres ne doit pas arrêter le serveur.
database.on('error', (error) => console.error('Connexion à la base perdue :', error.message))

await waitForDatabase(database)
await migrate(database)
const app = await createApp(config, database)
await app.listen({ port: config.port, host: '0.0.0.0' })
console.info(`Forme écoute sur le port ${config.port}`)

async function stop() {
  await app.close()
  await database.end()
}
process.once('SIGTERM', stop)
process.once('SIGINT', stop)

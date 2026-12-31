import { fileURLToPath } from 'node:url'

export interface Config {
  port: number
  databaseUrl: string
  setupCode: string | null
  isProduction: boolean
  webDirectory: string
  openFoodFactsUserAgent: string
}

const DEFAULT_PORT = 3000

export function readConfig(env: NodeJS.ProcessEnv = process.env): Config {
  // Quai fournit DATABASE_URL et POSTGRES_URL quand une base est ajoutée au projet.
  const databaseUrl = env.DATABASE_URL || env.POSTGRES_URL
  if (!databaseUrl) throw new Error('DATABASE_URL est absente : ajoute une base PostgreSQL.')
  return {
    port: Number(env.PORT) || DEFAULT_PORT,
    databaseUrl,
    setupCode: env.SETUP_CODE || null,
    isProduction: env.NODE_ENV === 'production',
    webDirectory: env.WEB_DIRECTORY || fileURLToPath(new URL('../../web/dist', import.meta.url)),
    openFoodFactsUserAgent: env.OPEN_FOOD_FACTS_USER_AGENT || 'Forme/1.0',
  }
}

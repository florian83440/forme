import { existsSync } from 'node:fs'
import cookie from '@fastify/cookie'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import serveStatic from '@fastify/static'
import {
  loginRequestSchema,
  passwordChangeSchema,
  setupRequestSchema,
  syncRequestSchema,
  type AccountStatus,
} from '@forme/shared'
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify'
import { ZodError } from 'zod'
import {
  changePassword,
  closeLogin,
  createAccount,
  deleteAccount,
  findAccountByPassword,
  findAccountByToken,
  hasAccount,
  isSameSecret,
  LOGIN_DURATION_DAYS,
  openLogin,
  type Account,
} from './accounts.ts'
import type { Config } from './config.ts'
import type { Database } from './database.ts'
import { lookUpProduct } from './products.ts'
import { synchronize } from './sync.ts'

const BODY_LIMIT_BYTES = 5 * 1024 * 1024
const SECONDS_PER_DAY = 86_400
const PASSWORD_LIMIT = { rateLimit: { max: 10, timeWindow: '15 minutes' } }
const PRODUCT_LIMIT = { rateLimit: { max: 15, timeWindow: '1 minute' } }
const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS']
const PUBLIC_API_ROUTES = ['/api/health', '/api/account', '/api/setup', '/api/login']

declare module 'fastify' {
  interface FastifyRequest {
    account: Account | null
  }
}

class HttpError extends Error {
  readonly statusCode: number
  constructor(statusCode: number, message: string) {
    super(message)
    this.statusCode = statusCode
  }
}

export async function createApp(config: Config, database: Database): Promise<FastifyInstance> {
  const app = Fastify({
    // Traefik est le seul relais devant l’app : on ne croit que l’adresse qu’il transmet.
    trustProxy: (_address, hop) => hop === 0,
    bodyLimit: BODY_LIMIT_BYTES,
    logger: config.isProduction ? { level: 'info' } : { level: 'warn' },
  })
  const cookieName = config.isProduction ? '__Host-forme' : 'forme'
  const cookieOptions = {
    path: '/',
    httpOnly: true,
    secure: config.isProduction,
    sameSite: 'strict',
  } as const

  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        // wasm-unsafe-eval : lecteur de code-barres ZXing en WebAssembly.
        scriptSrc: ["'self'", "'wasm-unsafe-eval'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
        mediaSrc: ["'self'", 'blob:'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: config.isProduction ? [] : null,
      },
    },
    strictTransportSecurity: config.isProduction,
  })
  await app.register(cookie)
  await app.register(rateLimit, {
    max: 300,
    timeWindow: '1 minute',
    // L'app garde tous ses fichiers hors ligne : elle en demande beaucoup d'un coup.
    allowList: (request) => !isApiRequest(request),
  })

  app.setErrorHandler((error: Error & { statusCode?: number }, request, reply) => {
    if (error instanceof ZodError) {
      return reply.code(400).send({ message: 'Données invalides.' })
    }
    const statusCode = error.statusCode ?? 500
    if (statusCode < 500) {
      const message =
        statusCode === 429 ? 'Trop d’essais. Réessaie dans quelques minutes.' : error.message
      return reply.code(statusCode).send({ message })
    }
    request.log.error({ err: error }, 'Erreur du serveur')
    return reply.code(statusCode).send({ message: 'Le serveur a rencontré un problème.' })
  })

  app.decorateRequest('account', null)
  app.addHook('onRequest', async (request) => {
    if (!isApiRequest(request)) return
    checkOrigin(request)
    const token = request.cookies[cookieName]
    if (token) request.account = await findAccountByToken(database, token)
    // Accès refusé par défaut : seules les routes listées sont publiques.
    const isPublic = PUBLIC_API_ROUTES.includes(request.routeOptions.url ?? '')
    if (!request.account && !(isPublic && request.method !== 'DELETE')) {
      throw new HttpError(401, 'Connecte-toi pour continuer.')
    }
  })
  app.addHook('onSend', async (request, reply) => {
    if (isApiRequest(request)) reply.header('Cache-Control', 'no-store')
  })

  async function logIn(reply: FastifyReply, account: Account): Promise<AccountStatus> {
    const token = await openLogin(database, account.id)
    reply.setCookie(cookieName, token, {
      ...cookieOptions,
      maxAge: LOGIN_DURATION_DAYS * SECONDS_PER_DAY,
    })
    return { hasAccount: true, account }
  }

  async function requirePassword(password: string): Promise<Account> {
    const account = await findAccountByPassword(database, password)
    if (!account) throw new HttpError(403, 'Mot de passe incorrect.')
    return account
  }

  // Sans requête à la base : une base lente ne doit pas faire tomber l'app dans Quai.
  app.get('/api/health', async () => ({ ok: true }))

  app.get('/api/account', async (request): Promise<AccountStatus> => {
    if (request.account) return { hasAccount: true, account: request.account }
    return { hasAccount: await hasAccount(database), account: null }
  })

  app.post('/api/setup', { config: PASSWORD_LIMIT }, async (request, reply) => {
    const { setupCode, name, password } = setupRequestSchema.parse(request.body)
    if (!config.setupCode) {
      throw new HttpError(403, 'SETUP_CODE n’est pas défini sur le serveur.')
    }
    if (!isSameSecret(setupCode, config.setupCode)) {
      throw new HttpError(403, 'Code d’installation incorrect.')
    }
    const account = await createAccount(database, name, password)
    if (!account) throw new HttpError(409, 'Un compte existe déjà.')
    return logIn(reply, account)
  })

  app.post('/api/login', { config: PASSWORD_LIMIT }, async (request, reply) => {
    const { password } = loginRequestSchema.parse(request.body)
    return logIn(reply, await requirePassword(password))
  })

  app.post('/api/logout', async (request, reply) => {
    const token = request.cookies[cookieName]
    if (token) await closeLogin(database, token)
    reply.clearCookie(cookieName, cookieOptions)
    return { ok: true }
  })

  app.post('/api/password', { config: PASSWORD_LIMIT }, async (request, reply) => {
    const { currentPassword, newPassword } = passwordChangeSchema.parse(request.body)
    const account = await requirePassword(currentPassword)
    await changePassword(database, account.id, newPassword)
    return logIn(reply, account)
  })

  app.delete('/api/account', { config: PASSWORD_LIMIT }, async (request, reply) => {
    const { password } = loginRequestSchema.parse(request.body)
    const account = await requirePassword(password)
    await deleteAccount(database, account.id)
    reply.clearCookie(cookieName, cookieOptions)
    return { ok: true }
  })

  app.post('/api/sync', async (request) => {
    const { cursor, changes } = syncRequestSchema.parse(request.body)
    return synchronize(database, request.account!.id, cursor, changes)
  })

  app.get<{ Params: { barcode: string } }>(
    '/api/products/:barcode',
    { config: PRODUCT_LIMIT },
    async (request) => {
      const { barcode } = request.params
      if (!/^\d{8,14}$/.test(barcode)) throw new HttpError(400, 'Code-barres invalide.')
      let product
      try {
        product = await lookUpProduct(barcode, config.openFoodFactsUserAgent)
      } catch (error) {
        request.log.warn({ err: error }, 'Open Food Facts indisponible')
        throw new HttpError(424, 'La base de produits ne répond pas.')
      }
      if (!product) throw new HttpError(404, 'Produit introuvable.')
      return product
    },
  )

  if (existsSync(config.webDirectory)) await serveWeb(app, config.webDirectory)
  return app
}

/** La route trouvée fait foi : l'adresse brute peut être encodée (« /%61pi »). */
function isApiRequest(request: FastifyRequest): boolean {
  return (request.routeOptions.url ?? request.url).startsWith('/api/')
}

/** Un navigateur envoie toujours Origin sur une écriture : il doit être celui de l'app. */
function checkOrigin(request: FastifyRequest): void {
  if (SAFE_METHODS.includes(request.method)) return
  const { origin } = request.headers
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.host) {
    throw new HttpError(403, 'Origine refusée.')
  }
}

async function serveWeb(app: FastifyInstance, webDirectory: string): Promise<void> {
  await app.register(serveStatic, {
    root: webDirectory,
    cacheControl: false,
    setHeaders(reply, path) {
      // Les fichiers de assets/ portent une empreinte dans leur nom, les autres non.
      const isHashed = /[\\/]assets[\\/]/.test(path)
      reply.header(
        'Cache-Control',
        isHashed ? 'public, max-age=31536000, immutable' : 'no-cache',
      )
    },
  })
  app.setNotFoundHandler((request, reply) => {
    const isPage = request.method === 'GET' && request.headers.accept?.includes('text/html')
    if (isPage && !isApiRequest(request)) return reply.sendFile('index.html')
    return reply.code(404).send({ message: 'Page introuvable.' })
  })
}

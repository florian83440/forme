import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { FastifyInstance, InjectOptions } from 'fastify'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.ts'
import { createDatabase, migrate, type Database } from '../src/database.ts'
import { readProduct } from '../src/products.ts'
import { MAX_RECORDS_PER_ACCOUNT } from '../src/sync.ts'

const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://forme:forme@127.0.0.1:5434/forme_test'
const USER = { email: 'test@example.com', name: 'Test', password: 'un-mot-de-passe-long' }
const OTHER_USER = { ...USER, email: 'autre@example.com', password: 'encore-un-mot-de-passe' }
const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000'
const ORIGIN = 'http://localhost:3000'

let database: Database
let app: FastifyInstance
let clientNumber = 0
const webDirectory = mkdtempSync(join(tmpdir(), 'forme-web-'))

beforeAll(async () => {
  writeFileSync(join(webDirectory, 'index.html'), '<title>Forme</title>')
  if (!new URL(TEST_DATABASE_URL).pathname.endsWith('_test')) {
    throw new Error('Les tests vident la base : son nom doit finir par _test.')
  }
  database = createDatabase(TEST_DATABASE_URL)
  await migrate(database)
  app = await createApp(
    {
      port: 0,
      databaseUrl: TEST_DATABASE_URL,
      isProduction: false,
      webDirectory,
      openFoodFactsUserAgent: 'Forme/test',
    },
    database,
  )
})
beforeEach(async () => {
  await database.query('DELETE FROM accounts')
  clientNumber++
})
afterAll(async () => {
  await app.close()
  await database.end()
  rmSync(webDirectory, { recursive: true })
})

function send(options: InjectOptions & { cookie?: string }) {
  const { cookie, headers, ...rest } = options
  return app.inject({
    ...rest,
    // Une adresse par test, pour ne pas partager la limite d'essais.
    remoteAddress: `10.0.0.${clientNumber}`,
    headers: { host: 'localhost:3000', origin: ORIGIN, ...(cookie ? { cookie } : {}), ...headers },
  })
}

async function createLoggedInCookie(user = USER): Promise<string> {
  const response = await send({ method: 'POST', url: '/api/signup', payload: user })
  expect(response.statusCode).toBe(200)
  const [cookie] = response.cookies
  return `${cookie!.name}=${cookie!.value}`
}

const weighIn = (kg: number, updatedAt: number) => ({
  type: 'weighIn',
  id: '2026-01-05',
  updatedAt,
  data: { date: '2026-01-05', kg },
})
async function readAccountId(cookie: string): Promise<string> {
  const response = await send({ method: 'GET', url: '/api/account', cookie })
  return response.json().account?.id ?? UNKNOWN_ID
}
async function sync(cookie: string, cursor: number, changes: unknown[] = []) {
  const accountId = await readAccountId(cookie)
  return send({ method: 'POST', url: '/api/sync', cookie, payload: { accountId, cursor, changes } })
}
const logIn = (email: string, password: string) =>
  send({ method: 'POST', url: '/api/login', payload: { email, password } })

describe('accès', () => {
  it('refuse les données sans connexion', async () => {
    expect((await sync('', 0)).statusCode).toBe(401)
    expect((await send({ method: 'GET', url: '/api/products/3017620422003' })).statusCode).toBe(401)
    expect(
      (await send({ method: 'DELETE', url: '/api/account', payload: { password: 'x' } })).statusCode,
    ).toBe(401)
    expect((await sync('forme=faux-jeton', 0)).statusCode).toBe(401)
  })

  it('protège aussi les adresses encodées', async () => {
    const product = await send({ method: 'GET', url: '/%61pi/products/3017620422003' })
    expect(product.statusCode).toBe(401)
    const login = await send({
      method: 'POST',
      url: '/%61pi/login',
      payload: { email: USER.email, password: USER.password },
      headers: { origin: 'https://ailleurs.example' },
    })
    expect(login.json().message).toBe('Origine refusée.')
  })

  it('limite les appels à l’API, pas les fichiers de l’app', async () => {
    const statuses = async (url: string) => {
      const responses = await Promise.all(
        Array.from({ length: 301 }, () => send({ method: 'GET', url })),
      )
      return new Set(responses.map((response) => response.statusCode))
    }
    expect(await statuses('/index.html')).toEqual(new Set([200]))
    expect(await statuses('/api/health')).toEqual(new Set([200, 429]))
  })

  it('crée un compte par e-mail, sans tenir compte des majuscules', async () => {
    await createLoggedInCookie()
    const sameEmail = { ...USER, email: ' TEST@Example.com ' }
    const signUp = (payload: object) => send({ method: 'POST', url: '/api/signup', payload })
    expect((await signUp(sameEmail)).statusCode).toBe(409)
    expect((await signUp({ ...USER, email: 'pas-un-email' })).statusCode).toBe(400)
    expect((await signUp({ ...OTHER_USER, password: 'court' })).statusCode).toBe(400)
    expect((await logIn(sameEmail.email, USER.password)).statusCode).toBe(200)
  })

  it('donne la même réponse pour un e-mail inconnu et un mauvais mot de passe', async () => {
    await createLoggedInCookie()
    const wrongPassword = await logIn(USER.email, 'mauvais')
    const unknownEmail = await logIn('inconnu@example.com', USER.password)
    expect(wrongPassword.statusCode).toBe(403)
    expect(unknownEmail.statusCode).toBe(403)
    expect(unknownEmail.json()).toEqual(wrongPassword.json())
  })

  it('sépare les données et les mots de passe de deux comptes', async () => {
    const cookie = await createLoggedInCookie()
    const otherCookie = await createLoggedInCookie(OTHER_USER)
    await sync(cookie, 0, [weighIn(80, 1000)])
    expect((await sync(otherCookie, 0)).json().changes).toEqual([])
    await sync(otherCookie, 0, [weighIn(60, 2000)])
    expect((await sync(cookie, 0)).json().changes).toEqual([weighIn(80, 1000)])

    const removeWith = (password: string) =>
      send({ method: 'DELETE', url: '/api/account', cookie: otherCookie, payload: { password } })
    expect((await removeWith(USER.password)).statusCode).toBe(403)
    expect((await removeWith(OTHER_USER.password)).statusCode).toBe(200)
    expect((await sync(cookie, 0)).json().changes).toEqual([weighIn(80, 1000)])
  })

  it('refuse les saisies d’un autre compte que celui du cookie', async () => {
    const cookie = await createLoggedInCookie()
    const accountId = await readAccountId(await createLoggedInCookie(OTHER_USER))
    const response = await send({
      method: 'POST',
      url: '/api/sync',
      cookie,
      payload: { accountId, cursor: 0, changes: [weighIn(80, 1000)] },
    })
    expect(response.statusCode).toBe(401)
    expect((await sync(cookie, 0)).json().changes).toEqual([])
  })

  it('donne un e-mail au compte créé avant les e-mails, avec le bon mot de passe', async () => {
    await createLoggedInCookie()
    await database.query('UPDATE accounts SET email = NULL')
    expect((await logIn('ancien@example.com', 'mauvais')).statusCode).toBe(403)
    expect((await logIn('ancien@example.com', USER.password)).json().account.email).toBe(
      'ancien@example.com',
    )
    expect((await logIn('pirate@example.com', USER.password)).statusCode).toBe(403)
  })

  it('limite les inscriptions répétées', async () => {
    const signUp = (index: number) =>
      send({
        method: 'POST',
        url: '/api/signup',
        payload: { ...USER, email: `test${index}@example.com` },
      })
    for (let index = 0; index < 5; index++) expect((await signUp(index)).statusCode).toBe(200)
    expect((await signUp(5)).statusCode).toBe(429)
  })

  it('pose un cookie protégé', async () => {
    const response = await send({ method: 'POST', url: '/api/signup', payload: USER })
    expect(response.cookies[0]).toMatchObject({ httpOnly: true, sameSite: 'Strict', path: '/' })
  })

  it('refuse une écriture venue d’un autre site', async () => {
    const cookie = await createLoggedInCookie()
    for (const origin of ['https://ailleurs.example', 'null', '']) {
      const response = await send({
        method: 'POST',
        url: '/api/sync',
        cookie,
        headers: { origin },
        payload: { cursor: 0, changes: [] },
      })
      expect(response.statusCode).toBe(403)
    }
  })

  it('bloque les essais répétés de mot de passe', async () => {
    await createLoggedInCookie()
    const attempt = () => logIn(USER.email, 'mauvais')
    for (let index = 0; index < 10; index++) expect((await attempt()).statusCode).toBe(403)
    expect((await attempt()).statusCode).toBe(429)
  })

  it('ferme les autres connexions quand le mot de passe change', async () => {
    const cookie = await createLoggedInCookie()
    const response = await send({
      method: 'POST',
      url: '/api/password',
      cookie,
      payload: { currentPassword: USER.password, newPassword: 'un-autre-mot-de-passe' },
    })
    expect(response.statusCode).toBe(200)
    expect((await sync(cookie, 0)).statusCode).toBe(401)
    const renewed = response.cookies[0]!
    expect((await sync(`${renewed.name}=${renewed.value}`, 0)).statusCode).toBe(200)
  })

  it('se déconnecte', async () => {
    const cookie = await createLoggedInCookie()
    expect((await send({ method: 'POST', url: '/api/logout', cookie })).statusCode).toBe(200)
    expect((await sync(cookie, 0)).statusCode).toBe(401)
  })

  it('supprime toutes les données avec le compte', async () => {
    const cookie = await createLoggedInCookie()
    await sync(cookie, 0, [weighIn(80, 1000)])
    const remove = (password: string) =>
      send({ method: 'DELETE', url: '/api/account', cookie, payload: { password } })
    expect((await remove('mauvais')).statusCode).toBe(403)
    expect((await remove(USER.password)).statusCode).toBe(200)
    const { rows } = await database.query('SELECT count(*) AS total FROM records')
    expect(rows[0].total).toBe(0)
  })
})

describe('synchronisation', () => {
  it('transmet une donnée à un autre appareil', async () => {
    const cookie = await createLoggedInCookie()
    await sync(cookie, 0, [weighIn(80, 1000)])
    const received = (await sync(cookie, 0)).json()
    expect(received.changes).toEqual([weighIn(80, 1000)])
    expect((await sync(cookie, received.cursor)).json().changes).toEqual([])
  })

  it('garde la modification la plus récente', async () => {
    const cookie = await createLoggedInCookie()
    await sync(cookie, 0, [weighIn(80, 2000)])
    const late = (await sync(cookie, 0, [weighIn(90, 1000)])).json()
    expect(late.changes).toEqual([weighIn(80, 2000)])
  })

  it('transmet une suppression', async () => {
    const cookie = await createLoggedInCookie()
    const first = (await sync(cookie, 0, [weighIn(80, 1000)])).json()
    await sync(cookie, 0, [{ ...weighIn(80, 2000), data: null }])
    expect((await sync(cookie, first.cursor)).json().changes[0].data).toBeNull()
  })

  it('ramène à maintenant une date dans le futur', async () => {
    const cookie = await createLoggedInCookie()
    const future = Date.now() + 86_400_000
    const { changes } = (await sync(cookie, 0, [weighIn(80, future)])).json()
    expect(changes[0].updatedAt).toBeLessThan(future)
  })

  it('refuse une donnée invalide', async () => {
    const cookie = await createLoggedInCookie()
    expect((await sync(cookie, 0, [weighIn(-5, 1000)])).statusCode).toBe(400)
    expect((await sync(cookie, 0, [{ ...weighIn(80, 1), type: 'autre' }])).statusCode).toBe(400)
  })

  it('renvoie tout si le curseur dépasse la base', async () => {
    const cookie = await createLoggedInCookie()
    await sync(cookie, 0, [weighIn(80, 1000)])
    expect((await sync(cookie, 999)).json().changes).toHaveLength(1)
  })

  it('refuse une donnée de plus quand le compte est plein', async () => {
    const cookie = await createLoggedInCookie()
    await database.query(
      `INSERT INTO records (account_id, type, id, data, updated_at, revision)
       SELECT id, 'weighIn', 'n' || n, '{"date":"2026-01-05","kg":80}', 1, n
       FROM accounts, generate_series(1, $1::int) AS n`,
      [MAX_RECORDS_PER_ACCOUNT],
    )
    await database.query('UPDATE accounts SET revision = $1', [MAX_RECORDS_PER_ACCOUNT])
    expect((await sync(cookie, 0, [weighIn(80, 1000)])).statusCode).toBe(413)
    expect((await sync(cookie, 0)).statusCode).toBe(200)
  })

  it('découpe un gros volume en pages', async () => {
    const cookie = await createLoggedInCookie()
    await database.query(
      `INSERT INTO records (account_id, type, id, data, updated_at, revision)
       SELECT id, 'weighIn', 'n' || n, '{"date":"2026-01-05","kg":80}', 1, n
       FROM accounts, generate_series(1, 2500) AS n`,
    )
    await database.query('UPDATE accounts SET revision = 2500')
    const first = (await sync(cookie, 0)).json()
    expect(first).toMatchObject({ hasMore: true, cursor: 2000 })
    const second = (await sync(cookie, first.cursor)).json()
    expect(second).toMatchObject({ hasMore: false, cursor: 2500 })
    expect(second.changes).toHaveLength(500)
  })
})

describe('produits', () => {
  it('ne remplace jamais une valeur absente par zéro', () => {
    const product = readProduct('12345678', { product_name: 'Skyr', nutriments: {} })
    expect(product).toMatchObject({ name: 'Skyr', kcal100g: null, protein100g: null })
  })

  it('ajoute la marque si le nom ne la contient pas', () => {
    const product = readProduct('12345678', {
      product_name_fr: 'Skyr nature',
      brands: 'Marque, Autre',
      nutriments: { 'energy-kcal_100g': '60', proteins_100g: 10 },
    })
    expect(product).toMatchObject({ name: 'Skyr nature Marque', kcal100g: 60, protein100g: 10 })
  })

  it('refuse un code mal formé', async () => {
    const cookie = await createLoggedInCookie()
    const response = await send({ method: 'GET', url: '/api/products/abc', cookie })
    expect(response.statusCode).toBe(400)
  })
})

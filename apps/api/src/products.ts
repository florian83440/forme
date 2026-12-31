import type { ProductLookup } from '@forme/shared'
import { z } from 'zod'

const API_URL = 'https://world.openfoodfacts.org/api/v3/product'
const FIELDS = 'product_name,product_name_fr,brands,nutriments,serving_quantity'
const TIMEOUT_MS = 8_000
const MAX_NAME_LENGTH = 150

// La base est remplie par des volontaires : un champ peut manquer ou arriver en texte.
const looseNumber = z
  .union([z.number(), z.string().trim().min(1).transform(Number)])
  .pipe(z.number().finite().min(0))
  .nullable()
  .catch(null)

const productSchema = z.object({
  product_name: z.string().catch(''),
  product_name_fr: z.string().catch(''),
  brands: z.string().catch(''),
  serving_quantity: looseNumber,
  nutriments: z
    .object({ 'energy-kcal_100g': looseNumber, proteins_100g: looseNumber })
    .catch({ 'energy-kcal_100g': null, proteins_100g: null }),
})

export function readProduct(barcode: string, body: unknown): ProductLookup {
  const product = productSchema.parse(body)
  const title = product.product_name_fr || product.product_name
  const brand = product.brands.split(',')[0]?.trim() ?? ''
  const hasBrand = !brand || title.toLowerCase().includes(brand.toLowerCase())
  return {
    barcode,
    name: (hasBrand ? title : `${title} ${brand}`).trim().slice(0, MAX_NAME_LENGTH),
    kcal100g: product.nutriments['energy-kcal_100g'],
    protein100g: product.nutriments.proteins_100g,
    portionG: product.serving_quantity,
  }
}

/** Cherche un produit dans Open Food Facts (licence ODbL). Renvoie null s'il est inconnu. */
export async function lookUpProduct(
  barcode: string,
  userAgent: string,
): Promise<ProductLookup | null> {
  const response = await fetch(`${API_URL}/${barcode}.json?fields=${FIELDS}`, {
    headers: { 'User-Agent': userAgent },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`Open Food Facts a répondu ${response.status}`)
  const body = z.object({ product: z.unknown().optional() }).parse(await response.json())
  return body.product ? readProduct(barcode, body.product) : null
}

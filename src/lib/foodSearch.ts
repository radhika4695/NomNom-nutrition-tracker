import type { CachedFood, NutrientsPer100g } from '../types'
import { db } from './db'

export interface FoodSearchResult {
  source: 'usda' | 'off'
  externalId: string
  name: string
  per100g: NutrientsPer100g
}

const USDA_KEY = import.meta.env.VITE_USDA_API_KEY as string | undefined

const USDA_NUTRIENT_IDS = { calories: 1008, protein: 1003, carbs: 1005, fat: 1004 } as const

/** Search USDA FoodData Central + Open Food Facts in parallel; merge + dedupe. */
export async function searchFoods(query: string): Promise<FoodSearchResult[]> {
  const q = query.trim()
  if (q.length < 2) return []

  const [usda, off] = await Promise.allSettled([searchUSDA(q), searchOpenFoodFacts(q)])
  const out: FoodSearchResult[] = []
  if (usda.status === 'fulfilled') out.push(...usda.value)
  if (off.status === 'fulfilled') out.push(...off.value)
  void cacheResults(out)
  return dedupeByName(out)
}

async function searchUSDA(query: string): Promise<FoodSearchResult[]> {
  if (!USDA_KEY) return []
  const params = new URLSearchParams({ api_key: USDA_KEY, query, pageSize: '10' })
  const res = await fetch(`https://api.nal.usda.gov/fdc/v1/foods/search?${params}`)
  if (!res.ok) throw new Error(`USDA request failed (HTTP ${res.status})`)
  const data = (await res.json()) as {
    foods?: {
      fdcId: number
      description: string
      foodNutrients: { nutrientId: number; amount: number }[]
    }[]
  }
  return (data.foods ?? []).map((f) => ({
    source: 'usda' as const,
    externalId: String(f.fdcId),
    name: f.description,
    per100g: {
      calories: f.foodNutrients.find((n) => n.nutrientId === USDA_NUTRIENT_IDS.calories)?.amount ?? 0,
      protein: f.foodNutrients.find((n) => n.nutrientId === USDA_NUTRIENT_IDS.protein)?.amount ?? 0,
      carbs: f.foodNutrients.find((n) => n.nutrientId === USDA_NUTRIENT_IDS.carbs)?.amount ?? 0,
      fat: f.foodNutrients.find((n) => n.nutrientId === USDA_NUTRIENT_IDS.fat)?.amount ?? 0,
    },
  }))
}

async function searchOpenFoodFacts(query: string): Promise<FoodSearchResult[]> {
  const params = new URLSearchParams({
    search_terms: query,
    search_simple: '1',
    action: 'process',
    json: '1',
    page_size: '10',
  })
  const res = await fetch(`https://world.openfoodfacts.org/cgi/search.pl?${params}`)
  if (!res.ok) throw new Error(`Open Food Facts request failed (HTTP ${res.status})`)
  const data = (await res.json()) as {
    products?: { code: string; product_name?: string; nutriments?: Record<string, number> }[]
  }
  return (data.products ?? [])
    .filter((p) => p.product_name && p.nutriments)
    .map((p) => ({
      source: 'off' as const,
      externalId: p.code,
      name: p.product_name as string,
      per100g: {
        calories: p.nutriments?.['energy-kcal_100g'] ?? 0,
        protein: p.nutriments?.['proteins_100g'] ?? 0,
        carbs: p.nutriments?.['carbohydrates_100g'] ?? 0,
        fat: p.nutriments?.['fat_100g'] ?? 0,
      },
    }))
}

async function cacheResults(results: FoodSearchResult[]) {
  if (results.length === 0) return
  const cached: CachedFood[] = results.map((r) => ({
    id: `${r.source}:${r.externalId}`,
    source: r.source,
    externalId: r.externalId,
    name: r.name,
    per100g: r.per100g,
    cachedAt: Date.now(),
  }))
  try {
    await db.cachedFoods.bulkPut(cached)
  } catch {
    /* best-effort; don't fail the search */
  }
}

export function dedupeByName(results: FoodSearchResult[]): FoodSearchResult[] {
  const seen = new Set<string>()
  return results.filter((r) => {
    const key = r.name.toLowerCase().trim()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}
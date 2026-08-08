import type { MealItem, NutritionSource } from '../types'

export interface Totals {
  calories: number
  protein: number
  carbs: number
  fat: number
}

export function sumItems(items: MealItem[]): Totals {
  return items.reduce<Totals>(
    (acc, it) => ({
      calories: acc.calories + it.calories,
      protein: acc.protein + it.protein,
      carbs: acc.carbs + it.carbs,
      fat: acc.fat + it.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  )
}

/** kcal per gram for each macro (Atwater factors). */
export const MACRO_KCAL_PER_GRAM = { protein: 4, carbs: 4, fat: 9 } as const

export interface MacroKcal {
  proteinKcal: number
  carbsKcal: number
  fatKcal: number
  total: number
}

/** Derives calorie contribution of each macro using Atwater factors. */
export function macroKcal(t: Pick<Totals, 'protein' | 'carbs' | 'fat'>): MacroKcal {
  const proteinKcal = t.protein * MACRO_KCAL_PER_GRAM.protein
  const carbsKcal = t.carbs * MACRO_KCAL_PER_GRAM.carbs
  const fatKcal = t.fat * MACRO_KCAL_PER_GRAM.fat
  return { proteinKcal, carbsKcal, fatKcal, total: proteinKcal + carbsKcal + fatKcal }
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10
}

/** Human-readable label for where an item's nutrition came from. */
export const SOURCE_LABELS: Record<NutritionSource, string> = {
  ai: 'AI estimate',
  usda: 'USDA database',
  off: 'Open Food Facts',
  manual: 'Manual entry',
}

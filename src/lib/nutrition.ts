import type { MealItem } from '../types'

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

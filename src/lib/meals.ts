import { db } from './db'
import type { Meal, MealItem, MealType } from '../types'

export interface MealInput {
  timestamp: number
  mealType: MealType
  items: MealItem[]
  photoId?: string
  notes?: string
}

export async function addMeal(input: MealInput): Promise<Meal> {
  const meal: Meal = { id: crypto.randomUUID(), ...input }
  await db.meals.add(meal)
  return meal
}

export async function updateMeal(id: string, changes: Partial<MealInput>) {
  await db.meals.update(id, { ...changes, updatedAt: Date.now() })
}

export async function deleteMeal(id: string) {
  const meal = await db.meals.get(id)
  if (meal?.photoId) await db.photos.delete(meal.photoId)
  await db.meals.delete(id)
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export type NutritionSource = 'ai' | 'usda' | 'off' | 'manual'

/** One food item inside a logged meal. Nutrients are absolute values for `grams`. */
export interface MealItem {
  name: string
  grams: number
  calories: number
  protein: number
  carbs: number
  fat: number
  source: NutritionSource
  /** 0–1, present only when source === 'ai' */
  confidence?: number
}

export interface Meal {
  id: string
  /** Unix ms */
  timestamp: number
  mealType: MealType
  items: MealItem[]
  /** References Photo.id when the meal has a picture */
  photoId?: string
  notes?: string
}

export interface Photo {
  id: string
  /** Downscaled JPEG (~1024px) */
  blob: Blob
  thumbnail: Blob
}

/** Simple key-value settings row (e.g. dailyCalorieGoal, macroTargets, units). */
export interface Setting {
  key: string
  value: string | number
}

export interface NutrientsPer100g {
  calories: number
  protein: number
  carbs: number
  fat: number
}

/** Normalized nutrition result cached from USDA FoodData Central or Open Food Facts. */
export interface CachedFood {
  /** `${source}:${externalId}` */
  id: string
  source: 'usda' | 'off'
  externalId: string
  name: string
  per100g: NutrientsPer100g
  /** Unix ms */
  cachedAt: number
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export type NutritionSource = 'ai' | 'usda' | 'off' | 'manual'

/** Quantity unit for a meal item. 'ml' suits beverages; nutritionally 1 ml ≈ 1 g for water-based drinks. */
export type QuantityUnit = 'g' | 'ml'

/** One food item inside a logged meal. Nutrients are absolute values for the given quantity. */
export interface MealItem {
  name: string
  /** Quantity in `unit` (field named `grams` for compatibility with Phase 2 data). */
  grams: number
  /** Defaults to 'g' when absent. */
  unit?: QuantityUnit
  calories: number
  protein: number
  carbs: number
  fat: number
  source: NutritionSource
  /** 0–1, present only when source === 'ai' */
  confidence?: number
  /** Per-100g values when source is usda/off; enables auto-recalc on grams change. */
  per100g?: NutrientsPer100g
}

export interface Meal {
  id: string
  /** Unix ms — when the meal was logged (used for day grouping). */
  timestamp: number
  /** Unix ms — set on every modification; absent if never edited. */
  updatedAt?: number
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

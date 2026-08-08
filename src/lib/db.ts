import Dexie, { type EntityTable } from 'dexie'
import type { CachedFood, Meal, Photo, Setting } from '../types'

const db = new Dexie('calorie-counter') as Dexie & {
  meals: EntityTable<Meal, 'id'>
  photos: EntityTable<Photo, 'id'>
  settings: EntityTable<Setting, 'key'>
  cachedFoods: EntityTable<CachedFood, 'id'>
}

db.version(1).stores({
  meals: 'id, timestamp, mealType',
  photos: 'id',
  settings: 'key',
  cachedFoods: 'id, source, name, cachedAt',
})

export { db }

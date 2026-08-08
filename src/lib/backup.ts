import { db } from './db'
import { base64ToBlob, blobToBase64 } from './blob'
import type { CachedFood, Meal, Photo, Setting } from '../types'

export interface Backup {
  version: number
  exportedAt: number
  meals: Meal[]
  photos: { id: string; blobB64: string; thumbnailB64: string }[]
  settings: Setting[]
  cachedFoods: CachedFood[]
}

/** Build a JSON backup of all local data (photos encoded as base64). */
export async function buildBackup(): Promise<string> {
  const [meals, photos, settings, cachedFoods] = await Promise.all([
    db.meals.toArray(),
    db.photos.toArray(),
    db.settings.toArray(),
    db.cachedFoods.toArray(),
  ])
  const photoBackup = await Promise.all(
    photos.map(async (p) => ({
      id: p.id,
      blobB64: await blobToBase64(p.blob),
      thumbnailB64: await blobToBase64(p.thumbnail),
    })),
  )
  const data: Backup = {
    version: 1,
    exportedAt: Date.now(),
    meals,
    photos: photoBackup,
    settings,
    cachedFoods,
  }
  return JSON.stringify(data, null, 2)
}

/** Restore a backup: clears all tables, then re-imports.
 *  Validates before clearing and aborts if the file is malformed or empty,
 *  so your current data is never wiped by a bad file. */
export async function restoreBackup(json: string): Promise<void> {
  let data: Backup
  try {
    data = JSON.parse(json) as Backup
  } catch {
    throw new Error('That file is not valid JSON.')
  }
  if (
    typeof data !== 'object' ||
    !Array.isArray(data.meals) ||
    !Array.isArray(data.photos) ||
    !Array.isArray(data.settings) ||
    !Array.isArray(data.cachedFoods)
  ) {
    throw new Error('That file does not look like a NomNom backup.')
  }
  if (data.meals.length === 0) {
    throw new Error('This backup contains no meals. Aborting so your current data stays intact.')
  }
  await db.transaction('rw', db.meals, db.photos, db.settings, db.cachedFoods, async () => {
    await Promise.all([
      db.meals.clear(),
      db.photos.clear(),
      db.settings.clear(),
      db.cachedFoods.clear(),
    ])
    await db.meals.bulkAdd(data.meals)
    if (data.photos.length) {
      await db.photos.bulkAdd(
        data.photos.map((p) => ({
          id: p.id,
          blob: base64ToBlob(p.blobB64),
          thumbnail: base64ToBlob(p.thumbnailB64),
        })) as Photo[],
      )
    }
    if (data.settings.length) await db.settings.bulkAdd(data.settings)
    if (data.cachedFoods.length) await db.cachedFoods.bulkAdd(data.cachedFoods)
  })
}
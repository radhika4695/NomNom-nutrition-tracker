import { db } from './db'
import type { Photo } from '../types'

export async function savePhoto(blob: Blob, thumbnail: Blob): Promise<Photo> {
  const photo: Photo = { id: crypto.randomUUID(), blob, thumbnail }
  await db.photos.add(photo)
  return photo
}

export async function deletePhoto(id: string) {
  await db.photos.delete(id)
}

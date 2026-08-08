import type { QuantityUnit } from '../types'

export interface EstimatedItem {
  name: string
  estimatedGrams: number
  unit: QuantityUnit
  calories: number
  protein: number
  carbs: number
  fat: number
  confidence: number
}

const MODEL = (import.meta.env.VITE_GEMINI_MODEL as string | undefined) || 'gemini-2.5-flash'
const API_KEY = import.meta.env.VITE_GEMINI_API_KEY as string | undefined

const PROMPT = [
  'You are a nutrition estimation assistant. Analyze this meal photo.',
  'Identify every distinct food or beverage item visible and estimate, per item:',
  '- name: short generic name (e.g. "grilled chicken breast", "white rice", "black coffee")',
  '- estimatedGrams: portion size in grams (solids) or milliliters (beverages)',
  '- unit: "g" for solid food, "ml" for beverages',
  '- calories: kcal for the estimated portion',
  '- protein / carbs / fat: grams for the estimated portion',
  '- confidence: 0–1 for your overall estimate',
  'Assume typical recipes and portion sizes. If no food or beverage is visible, return an empty array.',
].join('\n')

class GeminiHttpError extends Error {}

/** Estimate per-item nutrition from a meal photo using Gemini Flash. */
export async function estimateMealFromPhoto(photo: Blob): Promise<EstimatedItem[]> {
  if (!API_KEY) {
    throw new Error('Missing Gemini API key. Add VITE_GEMINI_API_KEY to .env and restart the dev server.')
  }
  const base64 = await blobToBase64(photo)
  let lastError: unknown
  // One retry, in case the model returns a malformed JSON payload.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const text = await callGemini(base64, photo.type || 'image/jpeg')
      return parseItems(text)
    } catch (e) {
      if (e instanceof GeminiHttpError) throw e // auth / rate-limit: don't retry
      lastError = e
    }
  }
  throw lastError instanceof Error ? lastError : new Error('AI estimation failed.')
}

async function callGemini(base64: string, mimeType: string): Promise<string> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': API_KEY as string,
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: PROMPT }, { inline_data: { mime_type: mimeType, data: base64 } }],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                name: { type: 'STRING' },
                estimatedGrams: { type: 'NUMBER' },
                unit: { type: 'STRING', enum: ['g', 'ml'] },
                calories: { type: 'NUMBER' },
                protein: { type: 'NUMBER' },
                carbs: { type: 'NUMBER' },
                fat: { type: 'NUMBER' },
                confidence: { type: 'NUMBER' },
              },
              required: [
                'name',
                'estimatedGrams',
                'unit',
                'calories',
                'protein',
                'carbs',
                'fat',
                'confidence',
              ],
            },
          },
        },
      }),
    },
  )

  if (!res.ok) {
    let msg = `Gemini request failed (HTTP ${res.status}).`
    try {
      const j = (await res.json()) as { error?: { message?: string } }
      if (j.error?.message) msg = j.error.message
    } catch {
      /* keep generic message */
    }
    if (res.status === 400 || res.status === 403) msg += ' Check your Gemini API key.'
    if (res.status === 429) msg += ' Free-tier rate limit hit — wait a minute and retry.'
    throw new GeminiHttpError(msg)
  }

  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[]
  }
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text
  if (typeof text !== 'string' || text.trim() === '') {
    throw new Error('Gemini returned an empty response.')
  }
  return text
}

export function parseItems(text: string): EstimatedItem[] {
  const cleaned = text.replace(/```(?:json)?/g, '').trim()
  const raw: unknown = JSON.parse(cleaned)
  if (!Array.isArray(raw)) throw new Error('AI response was not a JSON list.')
  return raw.flatMap((x): EstimatedItem[] => {
    if (typeof x !== 'object' || x === null) return []
    const o = x as Record<string, unknown>
    const name = typeof o.name === 'string' ? o.name.trim() : ''
    if (!name) return []
    const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0)
    return [
      {
        name,
        estimatedGrams: Math.round(num(o.estimatedGrams)),
        unit: o.unit === 'ml' ? 'ml' : 'g',
        calories: Math.round(num(o.calories)),
        protein: Math.round(num(o.protein) * 10) / 10,
        carbs: Math.round(num(o.carbs) * 10) / 10,
        fat: Math.round(num(o.fat) * 10) / 10,
        confidence: Math.min(1, Math.max(0, num(o.confidence))),
      },
    ]
  })
}

async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let bin = ''
  const CHUNK = 0x8000
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK))
  }
  return btoa(bin)
}
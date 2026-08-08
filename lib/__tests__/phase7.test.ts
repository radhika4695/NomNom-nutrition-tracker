import { describe, expect, it } from 'vitest'
import { addDays, startOfDay } from 'date-fns'
import { dayRange } from '../../src/lib/dates'
import { macroKcal, sumItems } from '../../src/lib/nutrition'
import { ACTIVITY_LEVELS, mifflinStJeor } from '../../src/lib/settings'
import { dedupeByName } from '../../src/lib/foodSearch'
import { parseItems } from '../../src/lib/gemini'
import type { MealItem } from '../../src/types'

function item(over: Partial<MealItem>): MealItem {
  return {
    name: 'x',
    grams: 0,
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    source: 'manual',
    ...over,
  }
}

describe('nutrition', () => {
  it('sums items', () => {
    const t = sumItems([item({ calories: 100, protein: 5, carbs: 10, fat: 2 })])
    expect(t).toEqual({ calories: 100, protein: 5, carbs: 10, fat: 2 })
  })

  it('sums multiple items', () => {
    const t = sumItems([
      item({ calories: 100, protein: 5, carbs: 10, fat: 2 }),
      item({ calories: 250, protein: 20, carbs: 30, fat: 8 }),
    ])
    expect(t.calories).toBe(350)
    expect(t.protein).toBe(25)
    expect(t.carbs).toBe(40)
    expect(t.fat).toBe(10)
  })

  it('applies Atwater factors correctly', () => {
    const mk = macroKcal({ protein: 50, carbs: 100, fat: 25 })
    expect(mk.proteinKcal).toBe(200)
    expect(mk.carbsKcal).toBe(400)
    expect(mk.fatKcal).toBe(225)
    expect(mk.total).toBe(825)
  })

  it('handles empty input', () => {
    expect(sumItems([])).toEqual({ calories: 0, protein: 0, carbs: 0, fat: 0 })
    expect(macroKcal({ protein: 0, carbs: 0, fat: 0 }).total).toBe(0)
  })
})

describe('dates', () => {
  it('dayRange returns inclusive start/end bounds', () => {
    const d = new Date(2026, 7, 7, 14, 30)
    const [start, end] = dayRange(d)
    expect(startOfDay(new Date(start)).getDate()).toBe(7)
    const nextDay = addDays(startOfDay(new Date(start)), 1)
    expect(end).toBeLessThanOrEqual(nextDay.getTime())
  })

  it('dayRange is localized to the given day', () => {
    const d = new Date(2026, 7, 7, 0, 0, 0)
    const [start] = dayRange(d)
    expect(start).toBe(d.getTime())
  })
})

describe('settings (Mifflin–St Jeor)', () => {
  it('calculates TDEE for a woman', () => {
    const v = mifflinStJeor('female', 70, 170, 30, 1.2)
    expect(v).toBeGreaterThan(1300)
    expect(v).toBeLessThan(1900)
  })

  it('calculates TDEE for a man', () => {
    const v = mifflinStJeor('male', 80, 180, 30, 1.55)
    expect(v).toBeGreaterThan(2500)
  })

  it('activity factors sum to the published set', () => {
    expect(ACTIVITY_LEVELS).toHaveLength(5)
    expect(ACTIVITY_LEVELS[0].factor).toBe(1.2)
    expect(ACTIVITY_LEVELS[4].factor).toBe(1.9)
  })
})

describe('foodSearch dedupeByName', () => {
  const mk = (name: string, source: 'usda' | 'off' = 'usda') => ({
    source,
    externalId: name,
    name,
    per100g: { calories: 10, protein: 0, carbs: 0, fat: 0 },
  })

  it('removes duplicate names (case-insensitive)', () => {
    const out = dedupeByName([mk('Oats'), mk('oats'), mk('Banana')])
    expect(out.map((r) => r.name)).toEqual(['Oats', 'Banana'])
  })

  it('keeps distinct names', () => {
    const out = dedupeByName([mk('Oats'), mk('Rice'), mk('Apple')])
    expect(out).toHaveLength(3)
  })

  it('preserves order (first occurrence wins)', () => {
    const out = dedupeByName([mk('Oats', 'off'), mk('oats', 'usda')])
    expect(out).toHaveLength(1)
    expect(out[0].source).toBe('off')
  })
})

describe('gemini parseItems', () => {
  it('parses a well-formed array', () => {
    const text = JSON.stringify([
      { name: 'Rice', estimatedGrams: 150, unit: 'g', calories: 200, protein: 4, carbs: 45, fat: 1, confidence: 0.8 },
    ])
    const out = parseItems(text)
    expect(out).toHaveLength(1)
    expect(out[0].name).toBe('Rice')
    expect(out[0].calories).toBe(200)
    expect(out[0].unit).toBe('g')
    expect(out[0].confidence).toBeCloseTo(0.8)
  })

  it('strips markdown code fences', () => {
    const text = '```json\n[{"name":"Egg","estimatedGrams":50,"unit":"g","calories":78,"protein":6,"carbs":1,"fat":5,"confidence":0.9}]\n```'
    const out = parseItems(text)
    expect(out).toHaveLength(1)
    expect(out[0].name).toBe('Egg')
  })

  it('clamps confidence to [0, 1]', () => {
    const text = JSON.stringify([{ name: 'A', estimatedGrams: 1, unit: 'g', calories: 1, protein: 0, carbs: 0, fat: 0, confidence: 1.7 }])
    expect(parseItems(text)[0].confidence).toBe(1)
    const t2 = JSON.stringify([{ name: 'A', estimatedGrams: 1, unit: 'g', calories: 1, protein: 0, carbs: 0, fat: 0, confidence: -0.5 }])
    expect(parseItems(t2)[0].confidence).toBe(0)
  })

  it('coerces non-numeric values to 0', () => {
    const text = JSON.stringify([{ name: 'A', estimatedGrams: 'bad', unit: 'g', calories: 50, protein: 'x', carbs: null, fat: undefined, confidence: 0.5 }])
    const out = parseItems(text)
    expect(out[0].estimatedGrams).toBe(0)
    expect(out[0].protein).toBe(0)
    expect(out[0].carbs).toBe(0)
    expect(out[0].fat).toBe(0)
    expect(out[0].calories).toBe(50)
  })

  it('normalizes unit to g|ml', () => {
    const text = JSON.stringify([{ name: 'Coffee', estimatedGrams: 240, unit: 'ml', calories: 5, protein: 0, carbs: 1, fat: 0, confidence: 0.4 }])
    expect(parseItems(text)[0].unit).toBe('ml')
    const text2 = JSON.stringify([{ name: 'Coffee', estimatedGrams: 240, unit: 'ounces', calories: 5, protein: 0, carbs: 1, fat: 0, confidence: 0.4 }])
    expect(parseItems(text2)[0].unit).toBe('g')
  })

  it('skips items without a name', () => {
    const text = JSON.stringify([{ name: '', estimatedGrams: 1, unit: 'g', calories: 1, protein: 0, carbs: 0, fat: 0, confidence: 1 }])
    expect(parseItems(text)).toHaveLength(0)
  })

  it('throws on non-list JSON', () => {
    expect(() => parseItems('{"foo":"bar"}')).toThrow()
    expect(() => parseItems('"hello"')).toThrow()
  })

  it('handles empty array', () => {
    expect(parseItems('[]')).toHaveLength(0)
  })
})
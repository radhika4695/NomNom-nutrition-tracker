import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Meal, MealItem, MealType, NutritionSource, NutrientsPer100g, QuantityUnit } from '../types'
import { db } from '../lib/db'
import { addMeal, updateMeal } from '../lib/meals'
import { deletePhoto, savePhoto } from '../lib/photos'
import { useObjectUrl } from '../lib/useObjectUrl'
import type { CapturedPhoto } from '../lib/images'
import { estimateMealFromPhoto } from '../lib/gemini'
import type { FoodSearchResult } from '../lib/foodSearch'
import PhotoCapture from './PhotoCapture'
import FoodSearch from './FoodSearch'

export const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack']

export const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snack',
}

interface Row {
  name: string
  grams: string
  unit: QuantityUnit
  calories: string
  protein: string
  carbs: string
  fat: string
  source: NutritionSource
  confidence?: number
  /** Set when source is usda/off; enables auto-recalc when grams change. */
  per100g?: NutrientsPer100g
}

const emptyRow = (): Row => ({
  name: '',
  grams: '',
  unit: 'g',
  calories: '',
  protein: '',
  carbs: '',
  fat: '',
  source: 'manual',
})

function toNumber(s: string): number {
  const n = Number(s)
  return Number.isFinite(n) && n > 0 ? Math.round(n * 10) / 10 : 0
}

function scale(per100g: NutrientsPer100g, grams: number) {
  const f = (grams <= 0 ? 100 : grams) / 100
  return {
    calories: String(Math.round(per100g.calories * f)),
    protein: String(Math.round(per100g.protein * f * 10) / 10),
    carbs: String(Math.round(per100g.carbs * f * 10) / 10),
    fat: String(Math.round(per100g.fat * f * 10) / 10),
  }
}

const GRID = 'grid-cols-[1fr_52px_44px_60px_50px_50px_50px_24px_22px] gap-1.5'

interface Props {
  day: Date
  meal?: Meal
  defaultMealType?: MealType
  onDone: () => void
}

export default function MealForm({ day, meal, defaultMealType = 'breakfast', onDone }: Props) {
  const [mealType, setMealType] = useState<MealType>(meal?.mealType ?? defaultMealType)
  const [notes, setNotes] = useState(meal?.notes ?? '')
  const [rows, setRows] = useState<Row[]>(
    meal
      ? meal.items.map((it) => ({
          name: it.name,
          grams: it.grams ? String(it.grams) : '',
          unit: it.unit ?? 'g',
          calories: String(it.calories),
          protein: it.protein ? String(it.protein) : '',
          carbs: it.carbs ? String(it.carbs) : '',
          fat: it.fat ? String(it.fat) : '',
          source: it.source,
          confidence: it.confidence,
          per100g: it.per100g,
        }))
      : [emptyRow()],
  )
  const [newPhoto, setNewPhoto] = useState<CapturedPhoto | null>(null)
  const [photoRemoved, setPhotoRemoved] = useState(false)
  const [showCapture, setShowCapture] = useState(false)
  const [saving, setSaving] = useState(false)
  const [estimating, setEstimating] = useState(false)
  const [error, setError] = useState('')
  const [searchingRow, setSearchingRow] = useState<number | null>(null)

  const existingPhoto = useLiveQuery(
    () => (meal?.photoId ? db.photos.get(meal.photoId) : undefined),
    [meal?.photoId],
  )
  const previewUrl = useObjectUrl(newPhoto?.blob ?? (photoRemoved ? undefined : existingPhoto?.blob))

  function updateRow(i: number, patch: Partial<Row>) {
    setRows((rs) =>
      rs.map((r, idx) => {
        if (idx !== i) return r
        const updated = { ...r, ...patch }
        if ('grams' in patch && updated.per100g) {
          const s = scale(updated.per100g, toNumber(updated.grams))
          updated.calories = s.calories
          updated.protein = s.protein
          updated.carbs = s.carbs
          updated.fat = s.fat
        }
        return updated
      }),
    )
  }

  function applySearchResult(i: number, result: FoodSearchResult) {
    setRows((rs) =>
      rs.map((r, idx) => {
        if (idx !== i) return r
        const s = scale(result.per100g, toNumber(r.grams))
        return {
          ...r,
          name: result.name,
          per100g: result.per100g,
          calories: s.calories,
          protein: s.protein,
          carbs: s.carbs,
          fat: s.fat,
          source: result.source,
          confidence: undefined,
        }
      }),
    )
    setSearchingRow(null)
  }

  async function estimate() {
    const blob = newPhoto?.blob ?? (photoRemoved ? undefined : existingPhoto?.blob)
    if (!blob) return
    setEstimating(true)
    setError('')
    try {
      const items = await estimateMealFromPhoto(blob)
      if (items.length === 0) {
        setError('AI could not identify any food in this photo — enter items manually.')
        return
      }
      const mapped: Row[] = items.map((it) => ({
        name: it.name,
        grams: it.estimatedGrams ? String(it.estimatedGrams) : '',
        unit: it.unit,
        calories: String(it.calories),
        protein: it.protein ? String(it.protein) : '',
        carbs: it.carbs ? String(it.carbs) : '',
        fat: it.fat ? String(it.fat) : '',
        source: 'ai',
        confidence: it.confidence,
      }))
      setRows((current) => {
        const hasContent = current.some((r) => r.name.trim() !== '')
        if (hasContent && !window.confirm('Replace current items with the AI estimates?')) {
          return current
        }
        return mapped
      })
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'AI estimation failed.'
      const offline = typeof navigator !== 'undefined' && !navigator.onLine
      setError(
        offline
          ? `You appear to be offline — AI estimation needs a connection. ${msg} You can still enter items manually below.`
          : `${msg} You can still enter items manually below.`,
      )
    } finally {
      setEstimating(false)
    }
  }

  async function save() {
    const items: MealItem[] = rows
      .filter((r) => r.name.trim() !== '')
      .map((r) => ({
        name: r.name.trim(),
        grams: toNumber(r.grams),
        unit: r.unit,
        calories: toNumber(r.calories),
        protein: toNumber(r.protein),
        carbs: toNumber(r.carbs),
        fat: toNumber(r.fat),
        source: r.source,
        ...(r.confidence !== undefined ? { confidence: r.confidence } : {}),
        ...(r.per100g !== undefined ? { per100g: r.per100g } : {}),
      }))
    if (items.length === 0) {
      setError('Add at least one item with a name.')
      return
    }
    if (items.every((it) => it.calories === 0)) {
      setError('At least one item needs calories.')
      return
    }
    setSaving(true)
    try {
      let photoId = meal?.photoId
      if (newPhoto) {
        const saved = await savePhoto(newPhoto.blob, newPhoto.thumbnail)
        if (meal?.photoId) await deletePhoto(meal.photoId)
        photoId = saved.id
      } else if (photoRemoved && meal?.photoId) {
        await deletePhoto(meal.photoId)
        photoId = undefined
      }

      if (meal) {
        await updateMeal(meal.id, {
          mealType,
          items,
          notes: notes.trim() || undefined,
          ...(photoId ? { photoId } : {}),
        })
        if (!photoId) {
          await db.meals
            .where('id')
            .equals(meal.id)
            .modify((m) => {
              delete m.photoId
            })
        }
      } else {
        const now = new Date()
        const ts = new Date(day)
        ts.setHours(now.getHours(), now.getMinutes(), now.getSeconds(), 0)
        await addMeal({
          timestamp: ts.getTime(),
          mealType,
          items,
          notes: notes.trim() || undefined,
          ...(photoId ? { photoId } : {}),
        })
      }
      onDone()
    } finally {
      setSaving(false)
    }
  }

  const inputCls =
    'w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-900'

  const SearchIcon = (
    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  )

  return (
    <div className="surface rounded-xl border border-emerald-300 bg-white p-4 shadow-sm dark:border-emerald-800 dark:bg-zinc-900">
      <h2 className="mb-3 font-semibold">{meal ? 'Edit meal' : 'Add meal'}</h2>

      <div className="mb-3 flex gap-1.5">
        {MEAL_TYPES.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setMealType(t)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
              mealType === t
                ? 'bg-emerald-600 text-white'
                : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
            }`}
          >
            {MEAL_LABELS[t]}
          </button>
        ))}
      </div>

      <div className="mb-3">
        <span className="mb-1 block text-sm text-zinc-500">Photo (optional)</span>
        {previewUrl && (
          <div className="flex items-start gap-3">
            <img src={previewUrl} alt="Meal" className="h-28 w-28 rounded-lg object-cover" />
            <div className="flex flex-col gap-1 text-sm">
              <button
                type="button"
                onClick={() => setShowCapture((s) => !s)}
                className="text-left text-emerald-600 hover:underline"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={() => void estimate()}
                disabled={estimating}
                className="text-left text-emerald-600 hover:underline disabled:opacity-50"
              >
                {estimating ? 'Estimating…' : 'Estimate with AI'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewPhoto(null)
                  setPhotoRemoved(true)
                  setShowCapture(false)
                }}
                className="text-left text-red-600 hover:underline"
              >
                Remove
              </button>
            </div>
          </div>
        )}
        {(!previewUrl || showCapture) && (
          <div className={previewUrl ? 'mt-2' : ''}>
            <PhotoCapture
              onPhoto={(p) => {
                setNewPhoto(p)
                setPhotoRemoved(false)
                setShowCapture(false)
              }}
            />
          </div>
        )}
      </div>

      {rows.some((r) => r.source === 'ai') && (
        <p className="mb-2 text-xs text-amber-600 dark:text-amber-400">
          AI estimates — review and adjust before saving. Tap the search icon to verify an item
          against USDA / Open Food Facts.
        </p>
      )}

      <div className="space-y-2">
        <div className={`grid ${GRID} text-xs text-zinc-500`}>
          <span>Item *</span>
          <span>qty</span>
          <span>unit</span>
          <span>kcal *</span>
          <span>prot</span>
          <span>carb</span>
          <span>fat</span>
          <span />
          <span />
        </div>
        {rows.map((r, i) => (
          <div key={i} className={`grid ${GRID}`}>
            <input
              className={inputCls}
              placeholder="e.g. Coffee"
              value={r.name}
              onChange={(e) => updateRow(i, { name: e.target.value })}
              required
              aria-required="true"
              aria-label="Item name (required)"
            />
            <input
              className={inputCls}
              type="number"
              min="0"
              placeholder={r.unit}
              value={r.grams}
              onChange={(e) => updateRow(i, { grams: e.target.value })}
            />
            <select
              className={inputCls}
              value={r.unit}
              onChange={(e) => updateRow(i, { unit: e.target.value as QuantityUnit })}
            >
              <option value="g">g</option>
              <option value="ml">ml</option>
            </select>
            <input
              className={inputCls}
              type="number"
              min="0"
              placeholder="kcal"
              value={r.calories}
              onChange={(e) => updateRow(i, { calories: e.target.value })}
              required
              aria-required="true"
              aria-label="Calories (required)"
            />
            <input
              className={inputCls}
              type="number"
              min="0"
              placeholder="g"
              value={r.protein}
              onChange={(e) => updateRow(i, { protein: e.target.value })}
            />
            <input
              className={inputCls}
              type="number"
              min="0"
              placeholder="g"
              value={r.carbs}
              onChange={(e) => updateRow(i, { carbs: e.target.value })}
            />
            <input
              className={inputCls}
              type="number"
              min="0"
              placeholder="g"
              value={r.fat}
              onChange={(e) => updateRow(i, { fat: e.target.value })}
            />
            <button
              type="button"
              onClick={() => setSearchingRow(i)}
              className={`flex items-center justify-center hover:text-emerald-600 ${
                r.source === 'usda' || r.source === 'off'
                  ? 'text-emerald-500'
                  : 'text-zinc-400'
              }`}
              title="Verify with food database"
            >
              {SearchIcon}
            </button>
            <button
              type="button"
              onClick={() => setRows((rs) => rs.filter((_, idx) => idx !== i))}
              className="flex items-center justify-center text-zinc-400 hover:text-red-600"
              title="Remove item"
            >
              ×
            </button>
          </div>
        ))}
      </div>

      {searchingRow !== null && searchingRow < rows.length && (
        <div className="mt-2">
          <FoodSearch
            initialQuery={rows[searchingRow]?.name ?? ''}
            onSelect={(result) => applySearchResult(searchingRow, result)}
            onClose={() => setSearchingRow(null)}
          />
        </div>
      )}

      <button
        type="button"
        onClick={() => setRows((rs) => [...rs, emptyRow()])}
        className="mt-2 text-sm text-emerald-600 hover:underline"
      >
        + Add item
      </button>
      <p className="mt-1 text-xs text-zinc-400">
        * required (at least one item needs a name and calories) · tap the search icon to verify an
        item against USDA or Open Food Facts
      </p>

      <input
        className={`${inputCls} mt-2`}
        placeholder="Notes (optional)"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => void save()}
          disabled={saving}
          className="rounded-lg bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {saving ? 'Saving…' : meal ? 'Save changes' : 'Log meal'}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="rounded-lg px-4 py-1.5 text-sm text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}
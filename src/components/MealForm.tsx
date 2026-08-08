import { useState } from 'react'
import type { Meal, MealItem, MealType, QuantityUnit } from '../types'
import { addMeal, updateMeal } from '../lib/meals'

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
}

const emptyRow = (): Row => ({
  name: '',
  grams: '',
  unit: 'g',
  calories: '',
  protein: '',
  carbs: '',
  fat: '',
})

function toNumber(s: string): number {
  const n = Number(s)
  return Number.isFinite(n) && n > 0 ? Math.round(n * 10) / 10 : 0
}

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
        }))
      : [emptyRow()],
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function updateRow(i: number, patch: Partial<Row>) {
    setRows((rs) => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)))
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
        source: 'manual' as const,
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
      if (meal) {
        await updateMeal(meal.id, { mealType, items, notes: notes.trim() || undefined })
      } else {
        const now = new Date()
        const ts = new Date(day)
        ts.setHours(now.getHours(), now.getMinutes(), now.getSeconds(), 0)
        await addMeal({ timestamp: ts.getTime(), mealType, items, notes: notes.trim() || undefined })
      }
      onDone()
    } finally {
      setSaving(false)
    }
  }

  const inputCls =
    'w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-900'

  return (
    <div className="rounded-xl border border-emerald-300 bg-white p-4 shadow-sm dark:border-emerald-800 dark:bg-zinc-900">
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

      <div className="space-y-2">
        <div className="grid grid-cols-[1fr_64px_56px_72px_56px_56px_56px_28px] gap-1.5 text-xs text-zinc-500">
          <span>Item</span>
          <span>qty</span>
          <span>unit</span>
          <span>kcal*</span>
          <span>prot</span>
          <span>carb</span>
          <span>fat</span>
          <span />
        </div>
        {rows.map((r, i) => (
          <div key={i} className="grid grid-cols-[1fr_64px_56px_72px_56px_56px_56px_28px] gap-1.5">
            <input
              className={inputCls}
              placeholder="e.g. Coffee"
              value={r.name}
              onChange={(e) => updateRow(i, { name: e.target.value })}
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
              onClick={() => setRows((rs) => rs.filter((_, idx) => idx !== i))}
              className="text-zinc-400 hover:text-red-600"
              title="Remove item"
            >
              ×
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setRows((rs) => [...rs, emptyRow()])}
        className="mt-2 text-sm text-emerald-600 hover:underline"
      >
        + Add item
      </button>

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

import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { addDays, format, isToday } from 'date-fns'
import { db } from '../lib/db'
import { dayRange } from '../lib/dates'
import { CALORIE_GOAL_KEY, DEFAULT_CALORIE_GOAL } from '../lib/settings'
import { sumItems } from '../lib/nutrition'
import type { Meal, MealType } from '../types'
import MealForm, { MEAL_LABELS, MEAL_TYPES } from '../components/MealForm'
import MealCard from '../components/MealCard'

export default function LogPage() {
  const [day, setDay] = useState(() => new Date())
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Meal | undefined>()
  const [formType, setFormType] = useState<MealType>('breakfast')

  const meals =
    useLiveQuery(async () => {
      const [start, end] = dayRange(day)
      return db.meals.where('timestamp').between(start, end, true, true).sortBy('timestamp')
    }, [day]) ?? []

  const goalRow = useLiveQuery(() => db.settings.get(CALORIE_GOAL_KEY), [])
  const goal = typeof goalRow?.value === 'number' ? goalRow.value : DEFAULT_CALORIE_GOAL

  const totals = sumItems(meals.flatMap((m) => m.items))
  const pct = goal > 0 ? Math.min(100, (totals.calories / goal) * 100) : 0
  const over = totals.calories > goal

  function openAdd(type: MealType) {
    setEditing(undefined)
    setFormType(type)
    setShowForm(true)
  }

  function openEdit(m: Meal) {
    setEditing(m)
    setFormType(m.mealType)
    setShowForm(true)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={() => setDay((d) => addDays(d, -1))}
          className="rounded-lg px-3 py-1.5 text-sm hover:bg-zinc-200 dark:hover:bg-zinc-800"
        >
          ‹ Prev
        </button>
        <div className="text-center">
          <div className="font-semibold">{format(day, 'EEEE, MMM d')}</div>
          {!isToday(day) && (
            <button
              onClick={() => setDay(new Date())}
              className="text-sm text-emerald-600 hover:underline"
            >
              Jump to today
            </button>
          )}
        </div>
        <button
          onClick={() => setDay((d) => addDays(d, 1))}
          className="rounded-lg px-3 py-1.5 text-sm hover:bg-zinc-200 dark:hover:bg-zinc-800"
        >
          Next ›
        </button>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-baseline justify-between">
          <span className="text-xl font-semibold">{Math.round(totals.calories)} kcal</span>
          <span className="text-sm text-zinc-500">of {goal} kcal goal</span>
        </div>
        <div className="mt-2 h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-800">
          <div
            className={`h-2.5 rounded-full transition-all ${over ? 'bg-red-500' : 'bg-emerald-500'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="mt-2 text-sm text-zinc-500">
          {over
            ? `${Math.round(totals.calories - goal)} kcal over goal`
            : `${Math.round(goal - totals.calories)} kcal remaining`}
          {' · '}P {Math.round(totals.protein)}g · C {Math.round(totals.carbs)}g · F{' '}
          {Math.round(totals.fat)}g
        </div>
      </div>

      {showForm && (
        <MealForm day={day} meal={editing} defaultMealType={formType} onDone={() => setShowForm(false)} />
      )}

      {MEAL_TYPES.map((type) => {
        const list = meals.filter((m) => m.mealType === type)
        return (
          <section key={type}>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-semibold">{MEAL_LABELS[type]}</h2>
              <button
                onClick={() => openAdd(type)}
                className="text-sm text-emerald-600 hover:underline"
              >
                + Add
              </button>
            </div>
            {list.length === 0 ? (
              <p className="text-sm text-zinc-400">Nothing logged.</p>
            ) : (
              <div className="space-y-2">
                {list.map((m) => (
                  <MealCard key={m.id} meal={m} onEdit={openEdit} />
                ))}
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}

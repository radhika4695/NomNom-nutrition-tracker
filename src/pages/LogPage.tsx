import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { addDays, format, isToday, startOfDay } from 'date-fns'
import { db } from '../lib/db'
import { dayRange } from '../lib/dates'
import { CALORIE_GOAL_KEY, DEFAULT_CALORIE_GOAL } from '../lib/settings'
import type { Meal, MealType } from '../types'
import MealForm from '../components/MealForm'
import MealCard from '../components/MealCard'
import BreakdownCard from '../components/BreakdownCard'
import { MEAL_LABELS, MEAL_TYPES } from '../lib/mealTypes'

const ACTIVE_DAY_KEY = 'nomnom-active-day'

function dayToKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`
}

function keyToDay(key: string): Date | undefined {
  const parts = key.split('-').map(Number)
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return undefined
  const d = new Date(parts[0], parts[1] - 1, parts[2])
  return Number.isNaN(d.getTime()) ? undefined : d
}

export default function LogPage() {
  const [day, setDay] = useState<Date>(() => {
    const saved = localStorage.getItem(ACTIVE_DAY_KEY)
    if (saved) {
      const d = keyToDay(saved)
      if (d) {
        // Don't restore a future date; cap at today.
        const todayStart = startOfDay(new Date()).getTime()
        if (d.getTime() <= todayStart) return d
      }
    }
    return new Date()
  })

  useEffect(() => {
    localStorage.setItem(ACTIVE_DAY_KEY, dayToKey(day))
  }, [day])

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

  // Most recent meal on a day earlier than today, for the empty-today nudge.
  const recentPrior = useLiveQuery(async () => {
    const todayStart = startOfDay(new Date()).getTime()
    return db.meals.where('timestamp').below(todayStart).reverse().first()
  }, [])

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

      <BreakdownCard meals={meals} goal={goal} />

      {isToday(day) && meals.length === 0 && recentPrior && (
        <div className="surface rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm dark:border-emerald-800 dark:bg-emerald-950/40">
          No meals logged yet today. You last logged on{' '}
          <strong>{format(new Date(recentPrior.timestamp), 'EEE, MMM d')}</strong> —{' '}
          <button
            onClick={() => setDay(startOfDay(new Date(recentPrior.timestamp)))}
            className="text-emerald-700 underline-offset-2 hover:underline dark:text-emerald-400"
          >
            view that day
          </button>
          . Your earlier data hasn&rsquo;t gone anywhere.
        </div>
      )}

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

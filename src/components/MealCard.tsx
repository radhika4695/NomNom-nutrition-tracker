import { useState } from 'react'
import { format } from 'date-fns'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Meal } from '../types'
import { db } from '../lib/db'
import { deleteMeal } from '../lib/meals'
import { useObjectUrl } from '../lib/useObjectUrl'
import { MEAL_LABELS } from '../lib/mealTypes'
import { MACRO_KCAL_PER_GRAM, SOURCE_LABELS, macroKcal, round1, sumItems } from '../lib/nutrition'

function MealThumbnail({ photoId }: { photoId: string }) {
  const photo = useLiveQuery(() => db.photos.get(photoId), [photoId])
  const url = useObjectUrl(photo?.thumbnail)
  if (!url) return null
  return <img src={url} alt="Meal" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
}

interface Props {
  meal: Meal
  onEdit: (meal: Meal) => void
}

export default function MealCard({ meal, onEdit }: Props) {
  const [expanded, setExpanded] = useState(false)
  const totals = sumItems(meal.items)
  const mk = macroKcal(totals)

  return (
    <div className="surface rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex gap-3">
        {meal.photoId && <MealThumbnail photoId={meal.photoId} />}
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-zinc-500">
              {MEAL_LABELS[meal.mealType]} · {format(meal.timestamp, 'h:mm a')}
              {meal.updatedAt && (
                <span className="text-zinc-400"> (edited {format(meal.updatedAt, 'h:mm a')})</span>
              )}
            </span>
            <span className="font-semibold">{Math.round(totals.calories)} kcal</span>
          </div>

          <ul className="mt-2 space-y-1">
            {meal.items.map((it, i) => (
              <li key={i} className="flex justify-between gap-4 text-sm">
                <span>
                  {it.name}
                  {it.grams ? (
                    <span className="text-zinc-400">
                      {' '}
                      · {it.grams} {it.unit ?? 'g'}
                    </span>
                  ) : null}
                  {it.source === 'ai' && <span className="text-zinc-400"> · AI est.</span>}
                </span>
                <span className="text-zinc-500">{Math.round(it.calories)} kcal</span>
              </li>
            ))}
          </ul>

          {meal.notes && <p className="mt-2 text-sm text-zinc-500">{meal.notes}</p>}

          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <span className="text-zinc-400">
              P {Math.round(totals.protein)}g · C {Math.round(totals.carbs)}g · F{' '}
              {Math.round(totals.fat)}g
            </span>
            <span className="flex-1" />
            <button
              onClick={() => setExpanded((e) => !e)}
              className="text-zinc-600 hover:underline dark:text-zinc-300"
            >
              {expanded ? 'Hide breakdown' : 'Breakdown'}
            </button>
            <button onClick={() => onEdit(meal)} className="text-emerald-600 hover:underline">
              Edit
            </button>
            <button
              onClick={() => {
                if (window.confirm('Delete this meal?')) void deleteMeal(meal.id)
              }}
              className="text-red-600 hover:underline"
            >
              Delete
            </button>
          </div>

          {expanded && (
            <div className="mt-3 space-y-3 border-t border-zinc-200 pt-3 dark:border-zinc-800">
              {meal.items.map((it, i) => {
                const itMk = macroKcal({ protein: it.protein, carbs: it.carbs, fat: it.fat })
                return (
                  <div key={i} className="text-sm">
                    <div className="font-medium">
                      {it.name}
                      {it.grams ? ` · ${it.grams} ${it.unit ?? 'g'}` : ''}
                    </div>
                    <ul className="mt-1 space-y-0.5 text-zinc-500">
                      <li>
                        Protein {round1(it.protein)}g &times; {MACRO_KCAL_PER_GRAM.protein} ={' '}
                        {Math.round(itMk.proteinKcal)} kcal
                      </li>
                      <li>
                        Carbs {round1(it.carbs)}g &times; {MACRO_KCAL_PER_GRAM.carbs} ={' '}
                        {Math.round(itMk.carbsKcal)} kcal
                      </li>
                      <li>
                        Fat {round1(it.fat)}g &times; {MACRO_KCAL_PER_GRAM.fat} ={' '}
                        {Math.round(itMk.fatKcal)} kcal
                      </li>
                    </ul>
                    <p className="mt-1 text-xs text-zinc-400">
                      &rarr; {Math.round(itMk.total)} kcal from macros · stated {Math.round(it.calories)}{' '}
                      kcal · source: {SOURCE_LABELS[it.source]}
                      {it.source === 'ai' && it.confidence !== undefined
                        ? ` (${Math.round(it.confidence * 100)}% confident)`
                        : ''}
                    </p>
                  </div>
                )
              })}
              <p className="text-xs text-zinc-500">
                Meal total: <strong>{Math.round(totals.calories)} kcal</strong> stated ·{' '}
                <strong>{Math.round(mk.total)} kcal</strong> from macros (P&times;4 + C&times;4 +
                F&times;9).
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
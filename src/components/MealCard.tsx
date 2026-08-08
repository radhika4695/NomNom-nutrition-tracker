import { format } from 'date-fns'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Meal } from '../types'
import { db } from '../lib/db'
import { sumItems } from '../lib/nutrition'
import { deleteMeal } from '../lib/meals'
import { useObjectUrl } from '../lib/useObjectUrl'
import { MEAL_LABELS } from './MealForm'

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
  const totals = sumItems(meal.items)

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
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
                </span>
                <span className="text-zinc-500">{Math.round(it.calories)} kcal</span>
              </li>
            ))}
          </ul>

          {meal.notes && <p className="mt-2 text-sm text-zinc-500">{meal.notes}</p>}

          <div className="mt-3 flex items-center gap-3 text-sm">
            <span className="text-zinc-400">
              P {Math.round(totals.protein)}g · C {Math.round(totals.carbs)}g · F{' '}
              {Math.round(totals.fat)}g
            </span>
            <span className="flex-1" />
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
        </div>
      </div>
    </div>
  )
}

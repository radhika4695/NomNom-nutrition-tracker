import { useLiveQuery } from 'dexie-react-hooks'
import { format } from 'date-fns'
import { db } from '../lib/db'

export default function DebugData() {
  const meals = useLiveQuery(() => db.meals.toArray(), []) ?? []
  const photosCount = useLiveQuery(() => db.photos.count(), []) ?? 0
  const byDay = meals.reduce<Record<string, number>>((acc, m) => {
    const k = format(new Date(m.timestamp), 'yyyy-MM-dd')
    acc[k] = (acc[k] ?? 0) + 1
    return acc
  }, {})
  return (
    <pre className="m-4 overflow-auto rounded bg-zinc-100 p-3 text-xs dark:bg-zinc-900">
      {JSON.stringify({ mealCount: meals.length, photosCount, byDay }, null, 2)}
    </pre>
  )
}
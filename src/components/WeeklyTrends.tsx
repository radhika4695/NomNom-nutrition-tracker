import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { addDays, eachDayOfInterval, endOfDay, format, startOfDay } from 'date-fns'
import { Bar, BarChart, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { db } from '../lib/db'
import { dayRange } from '../lib/dates'
import { CALORIE_GOAL_KEY, DEFAULT_CALORIE_GOAL } from '../lib/settings'
import { sumItems } from '../lib/nutrition'

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function WeeklyTrends() {
  const today = useMemo(() => new Date(), [])
  const weekStart = useMemo(() => startOfDay(addDays(today, -6)), [today])
  const weekEnd = useMemo(() => endOfDay(today), [today])
  const days = useMemo(() => eachDayOfInterval({ start: weekStart, end: weekEnd }), [weekStart, weekEnd])

  const meals =
    useLiveQuery(async () => {
      return db.meals.where('timestamp').between(weekStart.getTime(), weekEnd.getTime(), true, true).toArray()
    }, [weekStart, weekEnd]) ?? []

  const goalRow = useLiveQuery(() => db.settings.get(CALORIE_GOAL_KEY), [])
  const goal = typeof goalRow?.value === 'number' ? goalRow.value : DEFAULT_CALORIE_GOAL

  const data = days.map((d) => {
    const [s, e] = dayRange(d)
    const dayMeals = meals.filter((m) => m.timestamp >= s && m.timestamp <= e)
    const t = sumItems(dayMeals.flatMap((m) => m.items))
    return {
      label: DAY_LABELS[d.getDay()],
      date: format(d, 'MMM d'),
      calories: Math.round(t.calories),
      protein: Math.round(t.protein),
      carbs: Math.round(t.carbs),
      fat: Math.round(t.fat),
      over: t.calories > goal,
    }
  })

  const avgCalories = data.length ? Math.round(data.reduce((s, d) => s + d.calories, 0) / data.length) : 0
  const daysLogged = data.filter((d) => d.calories > 0).length

  return (
    <div className="space-y-6">
      <div className="surface rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-baseline justify-between">
          <h2 className="font-semibold">This week</h2>
          <span className="text-sm text-zinc-500">
            {format(weekStart, 'MMM d')} – {format(today, 'MMM d')}
          </span>
        </div>

        <div className="mt-3 flex gap-6 text-sm">
          <div>
            <span className="text-2xl font-semibold">{avgCalories}</span>
            <span className="ml-1 text-zinc-500">avg kcal/day</span>
          </div>
          <div>
            <span className="text-2xl font-semibold">{daysLogged}</span>
            <span className="ml-1 text-zinc-500">/ {days.length} days logged</span>
          </div>
          <div>
            <span className="text-2xl font-semibold">{goal}</span>
            <span className="ml-1 text-zinc-500">kcal goal</span>
          </div>
        </div>

        <div className="mt-4 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <XAxis dataKey="label" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} width={40} />
              <Tooltip
                contentStyle={{
                  borderRadius: 8,
                  border: '1px solid #e4e4e7',
                  fontSize: 12,
                  background: '#fff',
                }}
                labelFormatter={(l, payload) =>
                  payload?.[0]?.payload ? `${l} · ${payload[0].payload.date}` : String(l)
                }
                formatter={(v) => [`${v} kcal`, 'Calories']}
              />
              <ReferenceLine y={goal} stroke="#a1a1aa" strokeDasharray="4 4" />
              <Bar dataKey="calories" radius={[4, 4, 0, 0]}>
                {data.map((d, i) => (
                  <Cell key={i} fill={d.over ? '#ef4444' : 'var(--accent, #16a34a)'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-1 text-xs text-zinc-400">
          Bars above the dashed goal line turn red. The dashed line is your daily goal.
        </p>
      </div>

      <div className="surface rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-3 font-semibold">Daily macro totals (g)</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-zinc-500">
                <th className="py-1.5 pr-4 font-medium">Day</th>
                <th className="py-1.5 pr-4 font-medium">Calories</th>
                <th className="py-1.5 pr-4 font-medium">Protein</th>
                <th className="py-1.5 pr-4 font-medium">Carbs</th>
                <th className="py-1.5 font-medium">Fat</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d, i) => (
                <tr key={i} className="border-t border-zinc-100 dark:border-zinc-800">
                  <td className="py-1.5 pr-4 text-zinc-500">{d.label}</td>
                  <td className="py-1.5 pr-4 font-medium">{d.calories}</td>
                  <td className="py-1.5 pr-4 text-zinc-600 dark:text-zinc-300">{d.protein}g</td>
                  <td className="py-1.5 pr-4 text-zinc-600 dark:text-zinc-300">{d.carbs}g</td>
                  <td className="py-1.5 text-zinc-600 dark:text-zinc-300">{d.fat}g</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
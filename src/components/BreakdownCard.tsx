import type { Meal, MealType, NutritionSource } from '../types'
import { MEAL_LABELS, MEAL_TYPES } from '../lib/mealTypes'
import { MACRO_KCAL_PER_GRAM, SOURCE_LABELS, macroKcal, round1, sumItems } from '../lib/nutrition'

const TYPE_COLORS: Record<MealType, string> = {
  breakfast: 'bg-amber-400',
  lunch: 'bg-green-500',
  dinner: 'bg-violet-500',
  snack: 'bg-sky-400',
}

const ALL_SOURCES: NutritionSource[] = ['ai', 'usda', 'off', 'manual']

interface MacroRowProps {
  label: string
  grams: number
  perGram: number
  kcal: number
  pct: number
  barClass: string
}

function MacroRow({ label, grams, perGram, kcal, pct, barClass }: MacroRowProps) {
  return (
    <div className="mt-1.5">
      <div className="flex justify-between text-sm">
        <span>
          {label}{' '}
          <span className="text-zinc-400">
            {round1(grams)}g &times; {perGram} = {Math.round(kcal)} kcal
          </span>
        </span>
        <span className="text-zinc-500">{pct}%</span>
      </div>
      <div className="mt-1 h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800">
        <div className={`h-1.5 rounded-full ${barClass}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

interface Props {
  meals: Meal[]
  goal: number
}

export default function BreakdownCard({ meals, goal }: Props) {
  const items = meals.flatMap((m) => m.items)
  const totals = sumItems(items)
  const mk = macroKcal(totals)
  const pct = goal > 0 ? Math.min(100, (totals.calories / goal) * 100) : 0
  const over = totals.calories > goal

  const byType = MEAL_TYPES.map((t) => ({
    type: t,
    kcal: sumItems(meals.filter((m) => m.mealType === t).flatMap((m) => m.items)).calories,
  }))

  const bySource = ALL_SOURCES.map((src) => ({
    src,
    kcal: items.filter((i) => i.source === src).reduce((s, i) => s + i.calories, 0),
  })).filter((s) => s.kcal > 0)

  const pctOfMacro = (v: number) => (mk.total > 0 ? Math.round((v / mk.total) * 100) : 0)
  const pctOfTotal = (v: number) => (totals.calories > 0 ? Math.round((v / totals.calories) * 100) : 0)

  return (
    <div className="surface rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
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
        {' \u00b7 '}P {Math.round(totals.protein)}g · C {Math.round(totals.carbs)}g · F{' '}
        {Math.round(totals.fat)}g
      </div>

      <h3 className="mb-1 mt-4 text-xs font-semibold uppercase tracking-wide text-zinc-400">
        How calories are composed
      </h3>
      <MacroRow
        label="Protein"
        grams={totals.protein}
        perGram={MACRO_KCAL_PER_GRAM.protein}
        kcal={mk.proteinKcal}
        pct={pctOfMacro(mk.proteinKcal)}
        barClass="bg-green-500"
      />
      <MacroRow
        label="Carbs"
        grams={totals.carbs}
        perGram={MACRO_KCAL_PER_GRAM.carbs}
        kcal={mk.carbsKcal}
        pct={pctOfMacro(mk.carbsKcal)}
        barClass="bg-amber-500"
      />
      <MacroRow
        label="Fat"
        grams={totals.fat}
        perGram={MACRO_KCAL_PER_GRAM.fat}
        kcal={mk.fatKcal}
        pct={pctOfMacro(mk.fatKcal)}
        barClass="bg-sky-500"
      />
      <p className="mt-2 text-xs text-zinc-500">
        Macro-derived total: <strong>{Math.round(mk.total)} kcal</strong> = Protein&times;4 +
        Carbs&times;4 + Fat&times;9. Stated total:{' '}
        <strong>{Math.round(totals.calories)} kcal</strong> (sum of each item&rsquo;s calories).
        {Math.abs(mk.total - totals.calories) > 1 &&
          ' The two can differ because individual entries aren\u2019t always internally consistent.'}
      </p>

      <h3 className="mb-1 mt-4 text-xs font-semibold uppercase tracking-wide text-zinc-400">
        Calories by meal
      </h3>
      {totals.calories > 0 ? (
        <>
          <div className="flex h-2.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            {byType.map(
              (b) =>
                b.kcal > 0 && (
                  <div
                    key={b.type}
                    className={TYPE_COLORS[b.type]}
                    style={{ width: `${(b.kcal / totals.calories) * 100}%` }}
                    title={`${MEAL_LABELS[b.type]}: ${Math.round(b.kcal)} kcal`}
                  />
                ),
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-zinc-500">
            {byType.map((b) => (
              <span key={b.type} className="inline-flex items-center gap-1">
                <span className={`inline-block h-2 w-2 rounded-full ${TYPE_COLORS[b.type]}`} />
                {MEAL_LABELS[b.type]} {Math.round(b.kcal)} ({pctOfTotal(b.kcal)}%)
              </span>
            ))}
          </div>
        </>
      ) : (
        <p className="text-sm text-zinc-400">No meals logged yet.</p>
      )}

      {bySource.length > 0 && (
        <>
          <h3 className="mb-1 mt-4 text-xs font-semibold uppercase tracking-wide text-zinc-400">
            Calories by source
          </h3>
          <p className="text-sm text-zinc-500">
            {bySource
              .map((s) => `${SOURCE_LABELS[s.src]} ${Math.round(s.kcal)} kcal (${pctOfTotal(s.kcal)}%)`)
              .join(' \u00b7 ')}
          </p>
        </>
      )}

      <p className="mt-3 text-xs text-zinc-400">
        Totals are the sum of each item&rsquo;s calories. Tap a meal&rsquo;s &ldquo;Breakdown&rdquo;
        to see per-item macros and where each value came from.
      </p>
    </div>
  )
}
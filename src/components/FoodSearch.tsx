import { useEffect, useRef, useState } from 'react'
import { searchFoods, type FoodSearchResult } from '../lib/foodSearch'
import { SOURCE_LABELS } from '../lib/nutrition'

interface Props {
  initialQuery: string
  onSelect: (result: FoodSearchResult) => void
  onClose: () => void
}

export default function FoodSearch({ initialQuery, onSelect, onClose }: Props) {
  const [query, setQuery] = useState(initialQuery)
  const [results, setResults] = useState<FoodSearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) {
      setResults([])
      setLoading(false)
      return
    }
    let cancelled = false
    clearTimeout(debounceRef.current)
    setLoading(true)
    setError('')
    debounceRef.current = setTimeout(async () => {
      try {
        const r = await searchFoods(q)
        if (!cancelled) setResults(r)
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Search failed.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }, 350)
    return () => {
      cancelled = true
      clearTimeout(debounceRef.current)
    }
  }, [query])

  return (
    <div className="surface rounded-lg border border-emerald-300 bg-white p-3 dark:border-emerald-700 dark:bg-zinc-900">
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          type="text"
          className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-800"
          placeholder="Search food database…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 rounded-lg px-2.5 py-1.5 text-sm text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          Close
        </button>
      </div>

      {loading && <p className="mt-2 text-sm text-zinc-500">Searching databases…</p>}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {!loading && !error && results.length === 0 && query.trim().length >= 2 && (
        <p className="mt-2 text-sm text-zinc-400">No matches. Enter manually instead.</p>
      )}

      <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto">
        {results.map((r) => (
          <li key={`${r.source}:${r.externalId}`}>
            <button
              type="button"
              onClick={() => onSelect(r)}
              className="w-full rounded-lg px-2.5 py-1.5 text-left text-sm hover:bg-emerald-50 dark:hover:bg-emerald-950"
            >
              <div className="font-medium">{r.name}</div>
              <div className="text-xs text-zinc-500">
                {SOURCE_LABELS[r.source]} · {Math.round(r.per100g.calories)} kcal/100g · P{' '}
                {Math.round(r.per100g.protein)}g · C {Math.round(r.per100g.carbs)}g · F{' '}
                {Math.round(r.per100g.fat)}g
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
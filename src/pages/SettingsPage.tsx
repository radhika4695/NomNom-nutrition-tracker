import { useEffect, useRef, useState } from 'react'
import {
  ACTIVITY_LEVELS,
  CALORIE_GOAL_KEY,
  getCalorieGoal,
  mifflinStJeor,
  setSetting,
  type Sex,
} from '../lib/settings'
import {
  ACCENTS,
  BACKGROUNDS,
  type AccentKey,
  type AppearanceMode,
} from '../lib/themeDefs'
import { useThemeSettings } from '../lib/themeContext'
import { buildBackup, restoreBackup } from '../lib/backup'

function downloadText(text: string, filename: string) {
  const blob = new Blob([text], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export default function SettingsPage() {
  const [goal, setGoal] = useState('')
  const [saved, setSaved] = useState(false)
  const [sex, setSex] = useState<Sex>('female')
  const [age, setAge] = useState('')
  const [height, setHeight] = useState('')
  const [weight, setWeight] = useState('')
  const [activity, setActivity] = useState<number>(1.2)
  const [backupBusy, setBackupBusy] = useState<'' | 'export' | 'import'>('')
  const [backupMsg, setBackupMsg] = useState('')
  const [backupOk, setBackupOk] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function doExport() {
    setBackupBusy('export')
    setBackupMsg('')
    try {
      const json = await buildBackup()
      downloadText(json, `nomnom-backup-${new Date().toISOString().slice(0, 10)}.json`)
      setBackupOk(true)
      setBackupMsg('Export downloaded.')
    } catch {
      setBackupOk(false)
      setBackupMsg('Export failed.')
    } finally {
      setBackupBusy('')
      setTimeout(() => setBackupMsg(''), 2500)
    }
  }

  async function doImport(file: File | undefined) {
    if (!file) return
    if (!window.confirm('Import will REPLACE all current data with the file contents. Continue?')) {
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }
    setBackupBusy('import')
    setBackupMsg('')
    try {
      const text = await file.text()
      // Safety net: auto-download a snapshot of current data BEFORE importing,
      // so it's recoverable even if the chosen backup fails validation.
      try {
        const snapshot = await buildBackup()
        downloadText(snapshot, `nomnom-pre-import-snapshot-${new Date().toISOString().slice(0, 10)}.json`)
        setBackupMsg('Saved a snapshot of your current data. Importing…')
      } catch {
        /* best-effort snapshot; continue importing */
      }
      await restoreBackup(text)
      setBackupOk(true)
      setBackupMsg('Import complete — reloading…')
      setTimeout(() => window.location.reload(), 1000)
    } catch (e) {
      setBackupOk(false)
      setBackupMsg(e instanceof Error ? e.message : 'Import failed.')
      if (fileInputRef.current) fileInputRef.current.value = ''
      setBackupBusy('')
    }
  }

  useEffect(() => {
    void getCalorieGoal().then((g) => setGoal(String(g)))
  }, [])

  const estimate = (() => {
    const a = Number(age)
    const h = Number(height)
    const w = Number(weight)
    if (!a || !h || !w) return undefined
    return mifflinStJeor(sex, w, h, a, activity)
  })()

  async function saveGoal(value: number) {
    if (!Number.isFinite(value) || value <= 0) return
    await setSetting(CALORIE_GOAL_KEY, Math.round(value))
    setGoal(String(Math.round(value)))
    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
  }

  const inputCls =
    'w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-900'
  const labelCls = 'mb-1 block text-sm text-zinc-500'

  const { theme, set } = useThemeSettings()

  return (
    <div className="space-y-6">
      <section className="surface rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-3 font-semibold">Appearance</h2>

        <label className={labelCls}>Mode</label>
        <div className="mb-4 flex gap-1.5">
          {(['system', 'light', 'dark'] as AppearanceMode[]).map((m) => (
            <button
              key={m}
              onClick={() => set({ mode: m })}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium capitalize ${
                theme.mode === m
                  ? 'bg-emerald-600 text-white'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <label className={labelCls}>Accent color</label>
        <div className="mb-4 flex flex-wrap gap-2">
          {(Object.keys(ACCENTS) as AccentKey[]).map((k) => {
            const selected = theme.accent === k
            return (
              <button
                key={k}
                onClick={() => set({ accent: k })}
                title={ACCENTS[k].label}
                aria-label={ACCENTS[k].label}
                className={`h-8 w-8 rounded-full border-2 transition-transform ${
                  selected
                    ? 'scale-110 border-zinc-900 dark:border-white'
                    : 'border-transparent hover:scale-105'
                }`}
                style={{ backgroundColor: ACCENTS[k].color }}
              />
            )
          })}
        </div>

        <label className={labelCls}>Background &amp; vibrancy</label>
        <div className="grid grid-cols-2 gap-2">
          {BACKGROUNDS.map((b) => {
            const selected = theme.background === b.key
            return (
              <button
                key={b.key}
                onClick={() => set({ background: b.key })}
                className={`flex items-center gap-2 rounded-lg border p-2 text-left transition-colors ${
                  selected
                    ? 'border-emerald-500 dark:border-emerald-500'
                    : 'border-zinc-300 hover:border-zinc-400 dark:border-zinc-700 dark:hover:border-zinc-600'
                }`}
              >
                <span
                  className={`h-9 w-9 shrink-0 rounded-md ${
                    b.key === 'solid' ? 'bg-zinc-200 dark:bg-zinc-800' : `wallpaper-${b.key}`
                  }`}
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{b.label}</span>
                  <span className="block text-xs text-zinc-500">{b.desc}</span>
                </span>
              </button>
            )
          })}
        </div>
        <p className="mt-2 text-xs text-zinc-400">
          Aurora / Sunset / Graphite enable macOS-style frosted-glass panels over a colorful backdrop.
        </p>
      </section>

      <section className="surface rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-3 font-semibold">Daily calorie goal</h2>
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <label className={labelCls} htmlFor="goal">
              kcal per day *
            </label>
            <input
              id="goal"
              className={inputCls}
              type="number"
              min="1"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              required
              aria-required="true"
            />
          </div>
          <button
            onClick={() => void saveGoal(Number(goal))}
            className="rounded-lg bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Save
          </button>
        </div>
        {saved && <p className="mt-2 text-sm text-emerald-600">Saved.</p>}
      </section>

      <section className="surface rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-1 font-semibold">Estimate my goal</h2>
        <p className="mb-3 text-sm text-zinc-500">
          Mifflin–St Jeor equation × activity level. Treat it as a starting point. Fields marked *
          are needed for the estimate.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls} htmlFor="sex">
              Sex
            </label>
            <select
              id="sex"
              className={inputCls}
              value={sex}
              onChange={(e) => setSex(e.target.value as Sex)}
            >
              <option value="female">Female</option>
              <option value="male">Male</option>
            </select>
          </div>
          <div>
            <label className={labelCls} htmlFor="age">
              Age *
            </label>
            <input
              id="age"
              className={inputCls}
              type="number"
              min="1"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              required
              aria-required="true"
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="height">
              Height (cm) *
            </label>
            <input
              id="height"
              className={inputCls}
              type="number"
              min="1"
              value={height}
              onChange={(e) => setHeight(e.target.value)}
              required
              aria-required="true"
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="weight">
              Weight (kg) *
            </label>
            <input
              id="weight"
              className={inputCls}
              type="number"
              min="1"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              required
              aria-required="true"
            />
          </div>
          <div className="col-span-2">
            <label className={labelCls} htmlFor="activity">
              Activity level
            </label>
            <select
              id="activity"
              className={inputCls}
              value={activity}
              onChange={(e) => setActivity(Number(e.target.value))}
            >
              {ACTIVITY_LEVELS.map((l) => (
                <option key={l.factor} value={l.factor}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {estimate !== undefined && (
          <div className="mt-3 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 dark:bg-emerald-950">
            <span className="text-sm">
              Estimated maintenance: <strong>{estimate} kcal/day</strong>
            </span>
            <button
              onClick={() => void saveGoal(estimate)}
              className="rounded-lg bg-emerald-600 px-3 py-1 text-sm font-medium text-white hover:bg-emerald-700"
            >
              Use as goal
            </button>
          </div>
        )}
      </section>

      <p className="text-sm text-zinc-400">
        NomNom stores all data locally in this browser (IndexedDB). Nothing leaves your machine.
        Back up regularly — clearing browser data erases everything.
      </p>

      <section className="surface rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-1 font-semibold">Backup &amp; restore</h2>
        <p className="mb-3 text-sm text-zinc-500">
          Export all your meals, photos, and settings to a JSON file. Import replaces everything in
          this browser with the file&rsquo;s contents.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => void doExport()}
            disabled={backupBusy !== ''}
            className="rounded-lg bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {backupBusy === 'export' ? 'Exporting…' : 'Export to file'}
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={backupBusy === 'import'}
            className="rounded-lg bg-zinc-100 px-4 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-200 disabled:opacity-50 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
          >
            {backupBusy === 'import' ? 'Importing…' : 'Import from file'}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => void doImport(e.target.files?.[0])}
          />
        </div>
        {backupMsg && (
          <p className={`mt-2 text-sm ${backupOk ? 'text-emerald-600' : 'text-red-600'}`}>{backupMsg}</p>
        )}
      </section>
    </div>
  )
}

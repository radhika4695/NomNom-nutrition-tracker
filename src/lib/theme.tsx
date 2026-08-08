import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { db } from './db'

export type AppearanceMode = 'system' | 'light' | 'dark'
export type AccentKey = 'green' | 'blue' | 'purple' | 'pink' | 'red' | 'orange' | 'yellow' | 'graphite'
export type BackgroundKey = 'solid' | 'aurora' | 'sunset' | 'mono'
export type LogoKey = 'avocado' | 'camera-fork' | 'pixel-bite'

export interface Theme {
  mode: AppearanceMode
  accent: AccentKey
  background: BackgroundKey
  logo: LogoKey
}

export const DEFAULT_THEME: Theme = {
  mode: 'system',
  accent: 'green',
  background: 'solid',
  logo: 'avocado',
}

interface AccentDef {
  label: string
  color: string
  strong: string
}

export const ACCENTS: Record<AccentKey, AccentDef> = {
  green: { label: 'Green', color: '#16a34a', strong: '#15803d' },
  blue: { label: 'Blue', color: '#2563eb', strong: '#1d4ed8' },
  purple: { label: 'Purple', color: '#7c3aed', strong: '#6d28d9' },
  pink: { label: 'Pink', color: '#db2777', strong: '#be185d' },
  red: { label: 'Red', color: '#dc2626', strong: '#b91c1c' },
  orange: { label: 'Orange', color: '#ea580c', strong: '#c2410c' },
  yellow: { label: 'Yellow', color: '#d97706', strong: '#b45309' },
  graphite: { label: 'Graphite', color: '#52525b', strong: '#3f3f46' },
}

export const BACKGROUNDS: { key: BackgroundKey; label: string; desc: string }[] = [
  { key: 'solid', label: 'Solid', desc: 'Classic opaque panels' },
  { key: 'aurora', label: 'Aurora', desc: 'Teal & violet vibrancy' },
  { key: 'sunset', label: 'Sunset', desc: 'Warm pink-orange glow' },
  { key: 'mono', label: 'Graphite', desc: 'Muted monochrome glass' },
]

export const LOGO_OPTIONS: { key: LogoKey; label: string }[] = [
  { key: 'avocado', label: 'Smiling avocado' },
  { key: 'camera-fork', label: 'Camera-fork' },
  { key: 'pixel-bite', label: 'Pixel bite' },
]

const KEY = 'theme'

/** Apply theme to the document: accent CSS vars, dark class, vibrancy on body. */
export function applyTheme(theme: Theme) {
  if (typeof window === 'undefined') return
  const root = document.documentElement
  const accent = ACCENTS[theme.accent] ?? ACCENTS.green
  root.style.setProperty('--accent', accent.color)
  root.style.setProperty('--accent-strong', accent.strong)

  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const dark = theme.mode === 'dark' || (theme.mode === 'system' && prefersDark)
  root.classList.toggle('dark', dark)

  document.body.classList.toggle('vibrant', theme.background !== 'solid')
}

function safeParse(s: string): Partial<Theme> | undefined {
  try {
    return JSON.parse(s) as Partial<Theme>
  } catch {
    return undefined
  }
}

interface ThemeContextValue {
  theme: Theme
  set: (patch: Partial<Theme>) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(DEFAULT_THEME)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    void (async () => {
      const raw = (await db.settings.get(KEY))?.value
      const parsed = typeof raw === 'string' ? safeParse(raw) : undefined
      const next = { ...DEFAULT_THEME, ...parsed }
      setTheme(next)
      applyTheme(next)
      setLoaded(true)
    })()
  }, [])

  useEffect(() => {
    if (!loaded) return
    applyTheme(theme)
    void db.settings.put({ key: KEY, value: JSON.stringify(theme) })
  }, [theme, loaded])

  // Follow the OS dark-mode toggle when mode = system.
  useEffect(() => {
    if (theme.mode !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = () => applyTheme(theme)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [theme])

  const value: ThemeContextValue = {
    theme,
    set: (patch: Partial<Theme>) => setTheme((t) => ({ ...t, ...patch })),
  }
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useThemeSettings(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useThemeSettings must be used within ThemeProvider')
  return ctx
}
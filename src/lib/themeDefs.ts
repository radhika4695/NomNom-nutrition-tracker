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

export function safeParse(s: string): Partial<Theme> | undefined {
  try {
    return JSON.parse(s) as Partial<Theme>
  } catch {
    return undefined
  }
}

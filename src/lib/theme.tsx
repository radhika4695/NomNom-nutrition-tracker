import { useEffect, useState, type ReactNode } from 'react'
import { db } from './db'
import { DEFAULT_THEME, applyTheme, safeParse, type Theme } from './themeDefs'
import { ThemeContext, type ThemeContextValue } from './themeContext'

const KEY = 'theme'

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

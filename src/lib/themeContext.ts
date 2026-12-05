import { createContext, useContext } from 'react'
import type { Theme } from './themeDefs'

export interface ThemeContextValue {
  theme: Theme
  set: (patch: Partial<Theme>) => void
}

export const ThemeContext = createContext<ThemeContextValue | null>(null)

export function useThemeSettings(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useThemeSettings must be used within ThemeProvider')
  return ctx
}

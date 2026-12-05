import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom'
import LogPage from './pages/LogPage'
import TrendsPage from './pages/TrendsPage'
import AboutPage from './pages/AboutPage'
import DebugData from './pages/DebugData'
import SettingsPage from './pages/SettingsPage'
import { ThemeProvider } from './lib/theme'
import { useThemeSettings } from './lib/themeContext'
import { AvocadoMascot } from './components/AvocadoMascot'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-1.5 text-sm font-medium ${
    isActive
      ? 'bg-emerald-600 text-white'
      : 'text-zinc-600 hover:bg-zinc-200 dark:text-zinc-300 dark:hover:bg-zinc-800'
  }`

function Shell() {
  const { theme } = useThemeSettings()
  const bgClass = theme.background === 'solid' ? 'bg-zinc-50 dark:bg-zinc-950' : `wallpaper-${theme.background}`

  return (
    <BrowserRouter>
      <div className="relative min-h-svh text-zinc-900 dark:text-zinc-100">
        <div aria-hidden className={`fixed inset-0 -z-10 ${bgClass}`} />
        <header className="surface sticky top-0 z-10 border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
            <div className="flex items-center gap-3">
              <AvocadoMascot size={64} />
              <div className="flex flex-col leading-tight">
                <span className="text-2xl font-semibold tracking-tight">NomNom</span>
                <span className="text-[11px] font-medium tracking-wide text-zinc-500 dark:text-zinc-400">
                  Point. Capture. Nom.
                </span>
              </div>
            </div>
            <nav className="flex gap-1">
              <NavLink to="/" end className={linkClass}>
                Log
              </NavLink>
              <NavLink to="/trends" className={linkClass}>
                Trends
              </NavLink>
              <NavLink to="/about" className={linkClass}>
                About
              </NavLink>
              <NavLink to="/settings" className={linkClass}>
                Settings
              </NavLink>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-2xl px-4 py-6">
          <Routes>
            <Route path="/" element={<LogPage />} />
            <Route path="/trends" element={<TrendsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/debug-data" element={<DebugData />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <Shell />
    </ThemeProvider>
  )
}
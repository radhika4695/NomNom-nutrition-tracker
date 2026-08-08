import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom'
import LogPage from './pages/LogPage'
import SettingsPage from './pages/SettingsPage'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-1.5 text-sm font-medium ${
    isActive
      ? 'bg-emerald-600 text-white'
      : 'text-zinc-600 hover:bg-zinc-200 dark:text-zinc-300 dark:hover:bg-zinc-800'
  }`

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-svh bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
        <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
            <span className="font-semibold tracking-tight">Calorie Counter</span>
            <nav className="flex gap-1">
              <NavLink to="/" end className={linkClass}>
                Log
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
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

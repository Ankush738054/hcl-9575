// Toggles the application theme with an accessible Sun or Moon icon button.
import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const Icon = theme === 'dark' ? Sun : Moon
  const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={theme === 'dark'}
      title={label}
      className="inline-grid size-12 shrink-0 place-items-center rounded-control border border-border bg-surface text-muted transition-[background-color,border-color,color] duration-150 hover:bg-page hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
      onClick={toggleTheme}
    >
      <Icon aria-hidden="true" size={20} />
    </button>
  )
}

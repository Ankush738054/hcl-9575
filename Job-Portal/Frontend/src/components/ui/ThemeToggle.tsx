// Toggles the application theme with an accessible Sun or Moon pill icon button.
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
      className="inline-grid size-10 shrink-0 cursor-pointer place-items-center rounded-pill border border-border bg-surface text-text transition-colors duration-150 hover:border-text/40 hover:bg-surface-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      onClick={toggleTheme}
    >
      <Icon aria-hidden="true" size={17} />
    </button>
  )
}

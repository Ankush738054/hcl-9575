// Shows role-aware navigation, account controls, and the theme switch.
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import type { Role } from '../../types/enums'
import { Button } from '../ui/Button'
import { ThemeToggle } from '../ui/ThemeToggle'
import { NotificationBell } from './NotificationBell'

type NavigationItem = {
  label: string
  to: string
}

const roleNavigation: Record<Role, NavigationItem[]> = {
  CANDIDATE: [
    { label: 'Find Jobs', to: '/jobs' },
    { label: 'Saved Jobs', to: '/candidate/saved-jobs' },
    { label: 'My Applications', to: '/candidate/applications' },
    { label: 'My Profile', to: '/candidate/profile' },
  ],
  RECRUITER: [
    { label: 'Dashboard', to: '/recruiter/dashboard' },
    { label: 'My Jobs', to: '/recruiter/jobs' },
    { label: 'Post a Job', to: '/recruiter/jobs/new' },
    { label: 'Company', to: '/recruiter/company' },
  ],
  ADMIN: [{ label: 'Dashboard', to: '/admin' }],
}

const linkButtonClasses =
  'inline-flex h-10 items-center justify-center rounded-control border px-4 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

function getInitials(fullName: string): string {
  const words = fullName.trim().split(/\s+/).filter(Boolean)

  if (words.length === 0) {
    return 'U'
  }

  return words
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase()
}

export function Navbar() {
  const { isAuthenticated, user, role, logout } = useAuth()
  const location = useLocation()
  const navigationItems =
    isAuthenticated && role
      ? roleNavigation[role]
      : [{ label: 'Find Jobs', to: '/jobs' }]

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex min-h-20 w-full max-w-[1120px] flex-wrap items-center justify-between gap-x-8 gap-y-4 px-6 py-4"
      >
        <Link
          className="shrink-0 text-xl font-extrabold tracking-tight text-text"
          to="/"
        >
          JobPortal
        </Link>

        <div className="order-3 flex w-full flex-wrap justify-center gap-x-6 gap-y-3 md:order-none md:w-auto md:flex-1">
          {navigationItems.map((item) => (
            <NavLink
              key={item.to}
              end={item.to === '/recruiter/jobs/new'}
              className={({ isActive }) => {
                const active =
                  item.to === '/recruiter/jobs' &&
                  location.pathname === '/recruiter/jobs/new'
                    ? false
                    : isActive

                return `text-sm font-semibold transition-colors duration-150 hover:text-accent-text focus-visible:outline-2 focus-visible:outline-accent ${
                  active ? 'text-accent-text' : 'text-muted'
                }`
              }}
              to={item.to}
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {!isAuthenticated || !user ? (
            <>
              <Link
                className={`${linkButtonClasses} border-border bg-surface text-text hover:bg-page active:bg-border`}
                to="/login"
              >
                Login
              </Link>
              <Link
                className={`${linkButtonClasses} border-accent bg-accent text-accent-fg hover:border-accent-hover hover:bg-accent-hover`}
                to="/register"
              >
                Register
              </Link>
            </>
          ) : (
            <>
              <NotificationBell />
              <span
                aria-label={`${user.fullName} initials`}
                className="inline-grid size-10 shrink-0 place-items-center rounded-pill border border-border bg-page text-sm font-bold text-text"
                role="img"
              >
                {getInitials(user.fullName)}
              </span>
              <span className="hidden max-w-36 truncate text-sm font-semibold text-text sm:inline">
                {user.fullName}
              </span>
              <Button variant="ghost" size="sm" onClick={logout} type="button">
                Logout
              </Button>
            </>
          )}
        </div>
      </nav>
    </header>
  )
}

// Shows role-aware navigation with the RozgarHub wordmark, active accent indicator, and mobile drawer.
import { useEffect, useState } from 'react'
import { LogOut, Menu, X } from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { getMyProfile } from '../../api/candidateProfile'
import { useAuth } from '../../context/AuthContext'
import { useProtectedImage } from '../../hooks/useProtectedImage'
import type { Role } from '../../types/enums'
import { ThemeToggle } from '../ui/ThemeToggle'
import { BrandLogo } from './BrandLogo'
import { NotificationBell } from './NotificationBell'

type NavigationItem = {
  label: string
  to: string
}

const roleNavigation: Record<Role, NavigationItem[]> = {
  CANDIDATE: [
    { label: 'Jobs', to: '/jobs' },
    { label: 'Applications', to: '/candidate/applications' },
    { label: 'Saved', to: '/candidate/saved-jobs' },
    { label: 'Resume AI', to: '/candidate/profile' },
  ],
  RECRUITER: [
    { label: 'Dashboard', to: '/recruiter/dashboard' },
    { label: 'My Jobs', to: '/recruiter/jobs' },
    { label: 'Company', to: '/recruiter/company' },
  ],
  ADMIN: [{ label: 'Dashboard', to: '/admin' }],
}

const guestNavigation: NavigationItem[] = [
  { label: 'Jobs', to: '/jobs' },
  { label: 'Resume AI', to: '/candidate/profile' },
]

function getInitials(fullName: string): string {
  const words = fullName.trim().split(/\s+/).filter(Boolean)

  if (words.length === 0) {
    return 'RH'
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [hasCandidatePhoto, setHasCandidatePhoto] = useState(false)
  const [candidatePhotoVersion, setCandidatePhotoVersion] = useState(0)
  const isCandidate = isAuthenticated && role === 'CANDIDATE'

  useEffect(() => {
    if (!isCandidate) {
      setHasCandidatePhoto(false)
      return
    }

    const controller = new AbortController()
    let active = true

    getMyProfile(controller.signal)
      .then((profile) => {
        if (active && !controller.signal.aborted) {
          setHasCandidatePhoto(profile?.hasPhoto ?? false)
        }
      })
      .catch(() => {
        if (active && !controller.signal.aborted) {
          setHasCandidatePhoto(false)
        }
      })

    const handlePhotoChanged = () => {
      setCandidatePhotoVersion((version) => version + 1)
      getMyProfile()
        .then((profile) => {
          if (active) {
            setHasCandidatePhoto(profile?.hasPhoto ?? false)
          }
        })
        .catch(() => {
          // Keep current state if refresh fails quietly.
        })
    }

    window.addEventListener('candidate:photo-changed', handlePhotoChanged)

    return () => {
      active = false
      controller.abort()
      window.removeEventListener('candidate:photo-changed', handlePhotoChanged)
    }
  }, [isCandidate, user?.id])

  const candidatePhotoUrl = useProtectedImage(
    '/candidates/me/photo',
    isCandidate && hasCandidatePhoto,
    candidatePhotoVersion,
  )
  const navigationItems =
    isAuthenticated && role ? roleNavigation[role] : guestNavigation

  const getProfileLink = (): string => {
    if (role === 'CANDIDATE') return '/candidate/profile'
    if (role === 'RECRUITER') return '/recruiter/company'
    if (role === 'ADMIN') return '/admin'
    return '/login'
  }

  const isNavItemActive = (to: string, isActive: boolean): boolean => {
    if (to === '/recruiter/jobs' && location.pathname === '/recruiter/jobs/new') {
      return false
    }
    return isActive
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-page/90 backdrop-blur-md">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex h-18 w-full max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6"
      >
        <Link
          className="group shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          to="/"
          onClick={() => setMobileMenuOpen(false)}
        >
          <BrandLogo size="md" />
        </Link>

        <div className="hidden items-center gap-7 md:flex">
          {navigationItems.map((item) => (
            <NavLink
              key={item.to}
              end={item.to === '/recruiter/jobs/new'}
              className={({ isActive }) => {
                const active = isNavItemActive(item.to, isActive)
                return `relative py-1 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-accent ${
                  active
                    ? 'text-text after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[2.5px] after:rounded-full after:bg-accent'
                    : 'text-muted hover:text-text'
                }`
              }}
              to={item.to}
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {!isAuthenticated || !user ? (
            <>
              <Link
                className="hidden h-10 items-center justify-center rounded-pill px-4 text-sm font-semibold text-text transition-colors hover:bg-surface-muted sm:inline-flex"
                to="/login"
              >
                Log in
              </Link>
              <Link
                className="inline-flex h-10 items-center justify-center rounded-pill bg-ink px-5 text-sm font-semibold text-page transition-opacity hover:opacity-90 dark:bg-accent dark:text-accent-fg"
                to="/register"
              >
                <span className="sm:hidden">Join</span>
                <span className="hidden sm:inline">Post / Register</span>
              </Link>
            </>
          ) : (
            <>
              <NotificationBell />
              <Link
                to={getProfileLink()}
                aria-label={`${user.fullName} profile`}
                title={user.fullName}
                className="inline-grid size-10 shrink-0 place-items-center overflow-hidden rounded-pill bg-lavender text-xs font-extrabold text-lavender-ink transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {candidatePhotoUrl ? (
                  <img
                    src={candidatePhotoUrl}
                    alt={`${user.fullName} profile photo`}
                    className="size-full object-cover"
                  />
                ) : (
                  getInitials(user.fullName)
                )}
              </Link>
              {role === 'RECRUITER' && (
                <Link
                  to="/recruiter/jobs/new"
                  className="hidden h-10 items-center justify-center rounded-pill bg-ink px-5 text-sm font-semibold text-page transition-opacity hover:opacity-90 dark:bg-accent dark:text-accent-fg lg:inline-flex"
                >
                  Post a job
                </Link>
              )}
              <button
                type="button"
                onClick={logout}
                aria-label="Log out"
                title="Log out"
                className="hidden h-10 cursor-pointer items-center gap-1.5 rounded-pill border border-border bg-surface px-3.5 text-xs font-semibold text-text transition-colors hover:border-text/40 hover:bg-surface-muted/60 md:inline-flex"
              >
                <LogOut aria-hidden="true" size={14} />
                Logout
              </button>
            </>
          )}

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="inline-grid size-10 shrink-0 cursor-pointer place-items-center rounded-pill border border-border bg-surface text-text transition-colors hover:bg-surface-muted md:hidden"
          >
            {mobileMenuOpen ? (
              <X aria-hidden="true" size={18} />
            ) : (
              <Menu aria-hidden="true" size={18} />
            )}
          </button>
        </div>
      </nav>

      {mobileMenuOpen && (
        <div className="border-t border-border bg-surface px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1">
            {navigationItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `rounded-[12px] px-4 py-2.5 text-sm font-semibold transition-colors ${
                    isNavItemActive(item.to, isActive)
                      ? 'bg-accent text-accent-fg'
                      : 'text-text hover:bg-surface-muted'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            {role === 'RECRUITER' && (
              <Link
                to="/recruiter/jobs/new"
                onClick={() => setMobileMenuOpen(false)}
                className="mt-1 rounded-pill bg-ink px-4 py-2.5 text-center text-sm font-semibold text-page dark:bg-accent dark:text-accent-fg"
              >
                Post a job
              </Link>
            )}
            {!isAuthenticated ? (
              <div className="mt-2 flex gap-2 border-t border-border pt-3">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 rounded-pill border border-border bg-page py-2.5 text-center text-sm font-semibold text-text"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 rounded-pill bg-ink py-2.5 text-center text-sm font-semibold text-page dark:bg-accent dark:text-accent-fg"
                >
                  Register
                </Link>
              </div>
            ) : (
              <div className="mt-2 flex items-center justify-between border-t border-border pt-3">
                <span className="truncate text-sm font-semibold text-text">
                  {user?.fullName}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    logout()
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-pill border border-border px-3.5 py-1.5 text-xs font-semibold text-text"
                >
                  <LogOut aria-hidden="true" size={14} />
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

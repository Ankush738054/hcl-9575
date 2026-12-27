// Displays a minimal RozgarHub footer with real application routes only.
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { BrandLogo } from './BrandLogo'

export function Footer() {
  const { isAuthenticated, role } = useAuth()

  return (
    <footer className="mt-auto border-t border-border bg-page">
      <div className="mx-auto flex w-full max-w-[1200px] flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
        <Link to="/" className="group focus-visible:outline-2 focus-visible:outline-accent">
          <BrandLogo size="sm" />
        </Link>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm font-medium text-muted"
        >
          <Link to="/jobs" className="transition-colors hover:text-text">
            Jobs
          </Link>
          {isAuthenticated && role === 'CANDIDATE' && (
            <>
              <Link to="/candidate/applications" className="transition-colors hover:text-text">
                Applications
              </Link>
              <Link to="/candidate/saved-jobs" className="transition-colors hover:text-text">
                Saved
              </Link>
              <Link to="/candidate/profile" className="transition-colors hover:text-text">
                Resume AI
              </Link>
            </>
          )}
          {isAuthenticated && role === 'RECRUITER' && (
            <>
              <Link to="/recruiter/dashboard" className="transition-colors hover:text-text">
                Dashboard
              </Link>
              <Link to="/recruiter/jobs/new" className="transition-colors hover:text-text">
                Post a job
              </Link>
            </>
          )}
          {isAuthenticated && role === 'ADMIN' && (
            <Link to="/admin" className="transition-colors hover:text-text">
              Admin
            </Link>
          )}
          {!isAuthenticated && (
            <>
              <Link to="/login" className="transition-colors hover:text-text">
                Log in
              </Link>
              <Link to="/register" className="transition-colors hover:text-text">
                Register
              </Link>
            </>
          )}
        </nav>

        <p className="text-xs font-medium text-muted">
          © {new Date().getFullYear()} RozgarHub
        </p>
      </div>
    </footer>
  )
}

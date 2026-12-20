// Provides a responsive, shared brand-and-form layout for authentication pages.
import type { ReactNode } from 'react'
import { BriefcaseBusiness, ShieldCheck, UsersRound } from 'lucide-react'

type AuthShellProps = {
  children: ReactNode
}

const benefits = [
  {
    Icon: BriefcaseBusiness,
    text: 'Find opportunities that fit your next move.',
  },
  {
    Icon: UsersRound,
    text: 'Connect candidates with growing teams.',
  },
  {
    Icon: ShieldCheck,
    text: 'Keep your job search and hiring journey organized.',
  },
]

export function AuthShell({ children }: AuthShellProps) {
  return (
    <section className="bg-page">
      <div className="mx-auto grid min-h-[calc(100vh-9rem)] max-w-[1200px] items-center gap-12 px-6 py-10 lg:grid-cols-2 lg:gap-16 lg:py-16">
        <div className="relative hidden min-h-[520px] flex-col justify-center overflow-hidden rounded-card border border-border bg-surface p-12 lg:flex">
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 size-full text-dot opacity-35"
          >
            <defs>
              <pattern
                id="auth-dot-grid"
                width="24"
                height="24"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="2" cy="2" r="1" fill="currentColor" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#auth-dot-grid)" />
          </svg>
          <div className="relative">
            <p className="text-sm font-bold uppercase tracking-[0.12em] text-accent-text">
              HIRE / CONNECT
            </p>
            <h1 className="mt-8 max-w-lg text-5xl font-extrabold leading-tight tracking-tight text-text">
              Make your next move{' '}
              <span className="text-accent-text">matter.</span>
            </h1>
            <ul className="mt-10 space-y-6">
              {benefits.map(({ Icon, text }) => (
                <li key={text} className="flex items-start gap-4">
                  <span className="inline-grid size-10 shrink-0 place-items-center rounded-control border border-border bg-page text-accent-text">
                    <Icon aria-hidden="true" size={20} />
                  </span>
                  <span className="pt-2 text-sm leading-6 text-muted">
                    {text}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mx-auto w-full max-w-md">{children}</div>
      </div>
    </section>
  )
}

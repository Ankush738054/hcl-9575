// Provides the responsive split dark-panel and clean-form layout for RozgarHub auth pages.
import type { ReactNode } from 'react'
import { ArrowLeft, BriefcaseBusiness, Sparkles, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'

type AuthShellProps = {
  children: ReactNode
  badge?: string
  heading?: string
  subheading?: string
}

export function AuthShell({
  children,
  badge = 'Welcome back',
  heading = 'Your next role is one login away.',
  subheading = 'Track applications, analyze your resume with AI, and hear back from teams moving fast on RozgarHub.',
}: AuthShellProps) {
  return (
    <section className="bg-page">
      <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:py-12">
        <div className="mb-6 flex items-center justify-between lg:mb-8">
          <Link
            to="/jobs"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition-colors hover:text-text"
          >
            <ArrowLeft aria-hidden="true" size={16} />
            Back to jobs
          </Link>
        </div>

        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] lg:gap-16">
          <div className="dark-bento-glow relative hidden min-h-[540px] flex-col justify-between overflow-hidden rounded-[28px] border border-ink-border p-11 text-ink-fg shadow-float lg:flex">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-pill bg-accent px-3.5 py-1.5 text-xs font-extrabold text-accent-fg">
                <Zap aria-hidden="true" size={13} fill="currentColor" />
                {badge}
              </span>
              <h1 className="mt-6 max-w-md text-5xl font-extrabold leading-[1.06] tracking-[-0.03em] text-ink-fg">
                {heading}
              </h1>
              <p className="mt-5 max-w-md text-sm leading-6 text-ink-muted">
                {subheading}
              </p>
            </div>

            <div className="relative mt-10 flex flex-col gap-4">
              <div className="w-64 rounded-[20px] bg-accent p-5 text-accent-fg shadow-float">
                <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-accent-fg/80">
                  <BriefcaseBusiness aria-hidden="true" size={13} />
                  Application tracking
                </div>
                <p className="mt-2 text-lg font-extrabold leading-snug tracking-tight">
                  One timeline for every role you apply to.
                </p>
              </div>

              <div className="ml-auto w-68 rounded-[20px] bg-lavender p-5 text-lavender-ink shadow-float">
                <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-lavender-ink/70">
                  <Sparkles aria-hidden="true" size={13} />
                  AI Resume Review
                </div>
                <p className="mt-2 text-lg font-extrabold leading-snug tracking-tight">
                  Score, missing skills &amp; tailored suggestions.
                </p>
              </div>
            </div>
          </div>

          <div className="mx-auto w-full max-w-md">{children}</div>
        </div>
      </div>
    </section>
  )
}

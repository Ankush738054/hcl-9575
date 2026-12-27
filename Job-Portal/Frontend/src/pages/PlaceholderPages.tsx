// Provides styled 403 and 404 pages inside the shared RozgarHub container.
import { ArrowLeft, Compass, ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageContainer } from '../components/layout/PageContainer'

export function ForbiddenPage() {
  return (
    <PageContainer className="grid min-h-[65vh] place-items-center py-16">
      <div className="dark-bento-glow max-w-lg rounded-[28px] border border-ink-border p-10 text-center text-ink-fg shadow-float">
        <span className="mx-auto inline-grid size-14 place-items-center rounded-[16px] bg-pink text-pink-ink">
          <ShieldAlert aria-hidden="true" size={26} />
        </span>
        <p className="mt-6 text-xs font-bold uppercase tracking-[0.14em] text-accent-light">
          403 · Forbidden
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
          Access restricted
        </h1>
        <p className="mt-3 text-sm leading-6 text-ink-muted">
          You don&apos;t have permission to view this page on RozgarHub with your
          current account role.
        </p>
        <Link
          to="/"
          className="mt-7 inline-flex h-11 items-center gap-2 rounded-pill bg-accent px-6 text-sm font-extrabold text-accent-fg transition-colors hover:bg-accent-hover"
        >
          <ArrowLeft aria-hidden="true" size={16} />
          Back to home
        </Link>
      </div>
    </PageContainer>
  )
}

export function NotFoundPage() {
  return (
    <PageContainer className="grid min-h-[65vh] place-items-center py-16">
      <div className="dark-bento-glow max-w-lg rounded-[28px] border border-ink-border p-10 text-center text-ink-fg shadow-float">
        <span className="mx-auto inline-grid size-14 place-items-center rounded-[16px] bg-accent text-accent-fg">
          <Compass aria-hidden="true" size={26} />
        </span>
        <p className="mt-6 text-xs font-bold uppercase tracking-[0.14em] text-accent-light">
          404 · Not found
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
          Page not found
        </h1>
        <p className="mt-3 text-sm leading-6 text-ink-muted">
          The page you are looking for doesn&apos;t exist or may have moved.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            to="/jobs"
            className="inline-flex h-11 items-center gap-2 rounded-pill bg-accent px-6 text-sm font-extrabold text-accent-fg transition-colors hover:bg-accent-hover"
          >
            Browse jobs
          </Link>
          <Link
            to="/"
            className="inline-flex h-11 items-center rounded-pill border border-ink-border px-6 text-sm font-semibold text-ink-fg transition-colors hover:border-ink-fg/40"
          >
            Go home
          </Link>
        </div>
      </div>
    </PageContainer>
  )
}

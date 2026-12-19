// Displays a minimal footer for the application shell.
export function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto flex min-h-20 w-full max-w-[1120px] items-center px-6">
        <p className="text-sm font-medium text-muted">
          © {new Date().getFullYear()} JobPortal
        </p>
      </div>
    </footer>
  )
}

// Resolves backend relative image URLs against the configured API base path.
export function resolveApiUrl(path: string | null | undefined): string | null {
  if (!path) {
    return null
  }
  if (/^https?:\/\//i.test(path)) {
    return path
  }
  const apiBase = (
    import.meta.env.DEV ? '/api/v1' : (import.meta.env.VITE_API_BASE_URL ?? '/api/v1')
  ).replace(/\/+$/, '')

  if (path.startsWith('/api/v1')) {
    return `${apiBase}${path.slice('/api/v1'.length)}`
  }
  return `${apiBase}${path.startsWith('/') ? path : `/${path}`}`
}

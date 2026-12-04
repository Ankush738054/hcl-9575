const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? ''

export async function apiRequest(path, options = {}) {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
    body: options.body ? JSON.stringify(options.body) : undefined,
  })

  const responseText = await response.text()
  let payload = responseText

  if (responseText && response.headers.get('content-type')?.includes('application/json')) {
    try {
      payload = JSON.parse(responseText)
    } catch {
      throw new Error('The service returned invalid JSON.')
    }
  }

  if (!response.ok) {
    const message = typeof payload === 'string'
      ? payload
      : payload.message ?? payload.error ?? `Request failed (${response.status})`
    throw new Error(message || `Request failed (${response.status})`)
  }

  return payload
}

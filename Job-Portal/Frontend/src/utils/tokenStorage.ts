// Provides guarded access to the browser's persisted authentication token.
export function getToken(): string | null {
  try {
    return window.localStorage.getItem('token')
  } catch (error) {
    throw new Error('Unable to read token from localStorage.', { cause: error })
  }
}

export function setToken(token: string): void {
  try {
    window.localStorage.setItem('token', token)
  } catch (error) {
    throw new Error('Unable to save token to localStorage.', { cause: error })
  }
}

export function clearToken(): void {
  try {
    window.localStorage.removeItem('token')
  } catch (error) {
    throw new Error('Unable to clear token from localStorage.', { cause: error })
  }
}

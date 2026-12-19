// Clears persisted token and user data independently, reporting storage failures.
import { clearToken } from './tokenStorage'
import { clearUser } from './userStorage'

export function clearAuthStorage(): void {
  const errors: unknown[] = []

  try {
    clearToken()
  } catch (error) {
    errors.push(error)
  }

  try {
    clearUser()
  } catch (error) {
    errors.push(error)
  }

  if (errors.length > 0) {
    console.error('Unable to fully clear persisted authentication data.', errors)
  }
}

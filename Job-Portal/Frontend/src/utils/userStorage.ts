// Persists and validates the authenticated user in browser localStorage.
import type { Role } from '../types/enums'
import type { UserInfo } from '../types/auth'

const roles: readonly Role[] = ['CANDIDATE', 'RECRUITER', 'ADMIN']

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isUserInfo(value: unknown): value is UserInfo {
  return (
    isRecord(value) &&
    typeof value.id === 'number' &&
    Number.isFinite(value.id) &&
    typeof value.fullName === 'string' &&
    typeof value.email === 'string' &&
    typeof value.role === 'string' &&
    roles.some((role) => role === value.role) &&
    (typeof value.active === 'boolean' || value.active === null)
  )
}

export function getUser(): UserInfo | null {
  try {
    const storedUser = window.localStorage.getItem('user')

    if (storedUser === null) {
      return null
    }

    let parsedUser: unknown

    try {
      parsedUser = JSON.parse(storedUser)
    } catch (error) {
      console.warn('Invalid stored user data was cleared.', error)
      clearUser()
      return null
    }

    if (!isUserInfo(parsedUser)) {
      console.warn('Stored user data did not match the expected shape.')
      clearUser()
      return null
    }

    return parsedUser
  } catch (error) {
    throw new Error('Unable to read user from localStorage.', { cause: error })
  }
}

export function setUser(user: UserInfo): void {
  try {
    window.localStorage.setItem('user', JSON.stringify(user))
  } catch (error) {
    throw new Error('Unable to save user to localStorage.', { cause: error })
  }
}

export function clearUser(): void {
  try {
    window.localStorage.removeItem('user')
  } catch (error) {
    throw new Error('Unable to clear user from localStorage.', { cause: error })
  }
}

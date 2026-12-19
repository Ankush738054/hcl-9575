// Manages authentication state, persisted sessions, and unauthorized redirects.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { login as loginRequest, register as registerRequest } from '../api/auth'
import type {
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  UserInfo,
} from '../types/auth'
import type { Role } from '../types/enums'
import { clearAuthStorage } from '../utils/authStorage'
import { getHomePathForRole } from '../utils/auth'
import { getToken, setToken } from '../utils/tokenStorage'
import { getUser, setUser } from '../utils/userStorage'

type AuthState = {
  user: UserInfo | null
  token: string | null
}

type AuthContextValue = AuthState & {
  isAuthenticated: boolean
  role: Role | null
  login: (credentials: LoginRequest) => Promise<LoginResponse>
  register: (data: RegisterRequest) => Promise<UserInfo>
  logout: () => void
}

type AuthProviderProps = {
  children: ReactNode
}

const AuthContext = createContext<AuthContextValue | null>(null)

function getInitialAuthState(): AuthState {
  try {
    const token = getToken()
    const user = getUser()

    if (token && token.trim().length > 0 && user) {
      return { user, token }
    }

    if (token !== null || user !== null) {
      console.warn('Incomplete stored authentication data was cleared.')
      clearAuthStorage()
    }
  } catch (error) {
    console.error('Stored authentication data could not be restored.', error)
    clearAuthStorage()
  }

  return { user: null, token: null }
}

function getReturnPath(state: unknown): string | null {
  if (typeof state !== 'object' || state === null || !('from' in state)) {
    return null
  }

  const from = state.from

  if (
    typeof from !== 'object' ||
    from === null ||
    !('pathname' in from) ||
    typeof from.pathname !== 'string'
  ) {
    return null
  }

  const pathname = from.pathname

  if (!pathname.startsWith('/') || pathname.startsWith('//')) {
    return null
  }

  const search = 'search' in from && typeof from.search === 'string'
    ? from.search
    : ''
  const hash = 'hash' in from && typeof from.hash === 'string' ? from.hash : ''

  return `${pathname}${search}${hash}`
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [authState, setAuthState] = useState<AuthState>(getInitialAuthState)
  const location = useLocation()
  const navigate = useNavigate()

  const login = useCallback(
    async (credentials: LoginRequest): Promise<LoginResponse> => {
      const response = await loginRequest(credentials)

      if (typeof response.token !== 'string' || response.token.trim() === '') {
        throw new Error('Login response did not contain a valid token.')
      }

      try {
        setToken(response.token)
        setUser(response.user)
      } catch (error) {
        clearAuthStorage()
        setAuthState({ user: null, token: null })
        throw error
      }

      setAuthState({ user: response.user, token: response.token })
      navigate(
        getReturnPath(location.state) ??
          getHomePathForRole(response.user.role),
        { replace: true },
      )

      return response
    },
    [location.state, navigate],
  )

  const register = useCallback(
    (data: RegisterRequest): Promise<UserInfo> => registerRequest(data),
    [],
  )

  const logout = useCallback(() => {
    clearAuthStorage()
    setAuthState({ user: null, token: null })
    navigate('/login', { replace: true })
  }, [navigate])

  useEffect(() => {
    const handleUnauthorized: EventListener = () => {
      clearAuthStorage()
      setAuthState({ user: null, token: null })
      navigate('/login', { replace: true })
    }

    window.addEventListener('auth:unauthorized', handleUnauthorized)
    return () =>
      window.removeEventListener('auth:unauthorized', handleUnauthorized)
  }, [navigate])

  const value = useMemo<AuthContextValue>(
    () => ({
      ...authState,
      isAuthenticated: Boolean(authState.token && authState.user),
      role: authState.user?.role ?? null,
      login,
      register,
      logout,
    }),
    [authState, login, logout, register],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.')
  }

  return context
}

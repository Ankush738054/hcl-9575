// Configures the shared Axios client, token authorization, and API error handling.
import axios from 'axios'
import type { ApiError } from '../types/api'
import { clearAuthStorage } from '../utils/authStorage'
import { getToken } from '../utils/tokenStorage'

const client = axios.create({
  baseURL: import.meta.env.DEV
    ? '/api/v1'
    : import.meta.env.VITE_API_BASE_URL,
})

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isFieldError(
  value: unknown,
): value is { field: string; message: string } {
  return (
    isRecord(value) &&
    typeof value.field === 'string' &&
    typeof value.message === 'string'
  )
}

function isApiError(value: unknown): value is ApiError {
  return (
    isRecord(value) &&
    typeof value.timestamp === 'string' &&
    typeof value.status === 'number' &&
    typeof value.error === 'string' &&
    typeof value.message === 'string' &&
    typeof value.path === 'string'
  )
}

export function toApiError(error: unknown): ApiError {
  if (isApiError(error)) {
    return error
  }

  const axiosError = axios.isAxiosError<unknown>(error) ? error : undefined
  const response = axiosError?.response
  const data = isRecord(response?.data) ? response.data : {}
  const fieldErrors = Array.isArray(data.fieldErrors)
    ? data.fieldErrors.filter(isFieldError)
    : undefined

  return {
    timestamp:
      typeof data.timestamp === 'string'
        ? data.timestamp
        : new Date().toISOString(),
    status:
      response?.status ??
      (typeof data.status === 'number' ? data.status : 0),
    error:
      typeof data.error === 'string'
        ? data.error
        : (response?.statusText || 'Request Error'),
    message:
      typeof data.message === 'string'
        ? data.message
        : error instanceof Error
          ? error.message
          : 'An unexpected error occurred.',
    path:
      typeof data.path === 'string'
        ? data.path
        : (axiosError?.config?.url ?? ''),
    ...(fieldErrors ? { fieldErrors } : {}),
  }
}

client.interceptors.request.use((config) => {
  const token = getToken()

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

client.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const apiError = toApiError(error)
    const requestUrl = axios.isAxiosError(error) ? error.config?.url : undefined
    const requestPath = requestUrl?.split('?')[0].replace(/\/+$/, '')
    const isLoginRequest = requestPath?.endsWith('/auth/login') ?? false

    if (apiError.status === 401 && !isLoginRequest) {
      clearAuthStorage()
      window.dispatchEvent(new Event('auth:unauthorized'))
    }

    return Promise.reject(apiError)
  },
)

export default client

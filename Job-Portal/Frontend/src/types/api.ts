// Defines shared API error and Spring pagination response types.
export type ApiError = {
  timestamp: string
  status: number
  error: string
  message: string
  path: string
  fieldErrors?: Array<{
    field: string
    message: string
  }>
}

export type Page<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

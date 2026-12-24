// Defines authentication payloads and user data using backend DTO field names.
import type { Role } from './enums'

export type RegisterRequest = {
  role: Exclude<Role, 'ADMIN'>
  fullName: string
  email: string
  password: string
}

export type LoginRequest = {
  email: string
  password: string
}

export type UserInfo = {
  id: number
  fullName: string
  email: string
  role: Role
  active: boolean | null
}

export type LoginResponse = {
  token: string
  user: UserInfo
}

export type MessageResponse = {
  message: string
}

export type VerifyEmailRequest = {
  email: string
  otp: string
}

export type ResendOtpRequest = {
  email: string
}

export type ForgotPasswordRequest = {
  email: string
}

export type ResetPasswordRequest = {
  token: string
  newPassword: string
}

// Sends typed registration and login requests through the shared Axios client.
import client from './client'
import type {
  ForgotPasswordRequest,
  LoginRequest,
  LoginResponse,
  MessageResponse,
  RegisterRequest,
  ResendOtpRequest,
  ResetPasswordRequest,
  UserInfo,
  VerifyEmailRequest,
} from '../types/auth'

export async function register(data: RegisterRequest): Promise<UserInfo> {
  const response = await client.post<UserInfo>('/auth/register', data)
  return response.data
}

export async function login(credentials: LoginRequest): Promise<LoginResponse> {
  const response = await client.post<LoginResponse>('/auth/login', credentials)
  return response.data
}

export async function verifyEmail(
  data: VerifyEmailRequest,
): Promise<MessageResponse> {
  const response = await client.post<MessageResponse>('/auth/verify-email', data)
  return response.data
}

export async function resendOtp(
  data: ResendOtpRequest,
): Promise<MessageResponse> {
  const response = await client.post<MessageResponse>('/auth/resend-otp', data)
  return response.data
}

export async function forgotPassword(
  data: ForgotPasswordRequest,
): Promise<MessageResponse> {
  const response = await client.post<MessageResponse>(
    '/auth/forgot-password',
    data,
  )
  return response.data
}

export async function resetPassword(
  data: ResetPasswordRequest,
): Promise<MessageResponse> {
  const response = await client.post<MessageResponse>(
    '/auth/reset-password',
    data,
  )
  return response.data
}

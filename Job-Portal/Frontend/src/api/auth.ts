// Sends typed registration and login requests through the shared Axios client.
import client from './client'
import type {
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  UserInfo,
} from '../types/auth'

export async function register(data: RegisterRequest): Promise<UserInfo> {
  const response = await client.post<UserInfo>('/auth/register', data)
  return response.data
}

export async function login(credentials: LoginRequest): Promise<LoginResponse> {
  const response = await client.post<LoginResponse>('/auth/login', credentials)
  return response.data
}

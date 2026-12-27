
import { api } from './api'

import type {
  AuthResponse,
  LoginInput,
  SignupInput,
  User,
} from '../types/auth'

export async function login(
  input: LoginInput
): Promise<AuthResponse> {
  const response =
    await api.post<AuthResponse>(
      '/auth/login',
      input
    )

  return response.data
}

export async function signup(
  input: SignupInput
): Promise<AuthResponse> {
  const response =
    await api.post<AuthResponse>(
      '/auth/signup',
      input
    )

  return response.data
}

export async function getCurrentUser(
  token: string
): Promise<User> {
  const response = await api.get<{
    user: User
  }>('/auth/me', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  return response.data.user
}

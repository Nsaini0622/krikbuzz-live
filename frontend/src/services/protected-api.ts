
import axios from 'axios'
import { useAuthStore } from '../stores/auth.store'

export const protectedApi = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL || '/api',

  timeout: 10000,

  headers: {
    'Content-Type': 'application/json',
  },
})

protectedApi.interceptors.request.use(
  (config) => {
    const token =
      useAuthStore.getState().token

    if (token) {
      config.headers.Authorization =
        `Bearer ${token}`
    }

    return config
  }
)

protectedApi.interceptors.response.use(
  (response) => response,

  (error) => {
    const currentToken =
      useAuthStore.getState().token

    const requestToken =
      error.config?.headers?.Authorization

    if (
      error.response?.status === 401 &&
      currentToken &&
      requestToken === `Bearer ${currentToken}`
    ) {
      useAuthStore.getState().logout()
    }

    return Promise.reject(error)
  }
)

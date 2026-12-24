
import { create } from 'zustand'
import {
  persist,
  createJSONStorage,
} from 'zustand/middleware'

import axios from 'axios'

import * as authService from '../services/auth.service'

import type {
  User,
  LoginInput,
  SignupInput,
} from '../types/auth'

import {
  getErrorMessage,
} from '../utils/error'

interface AuthState {
  user: User | null
  token: string | null

  loading: boolean
  initialized: boolean
  error: string | null

  login: (input: LoginInput) => Promise<void>
  signup: (input: SignupInput) => Promise<void>

  initialize: () => Promise<void>
  logout: () => void
  clearError: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,

      loading: false,
      initialized: false,
      error: null,

      login: async (input) => {
        set({
          loading: true,
          error: null,
        })

        try {
          const result =
            await authService.login(input)

          set({
            user: result.user,
            token: result.token,
            loading: false,
            initialized: true,
          })
        } catch (error) {
          set({
            loading: false,
            error: getErrorMessage(error),
          })

          throw error
        }
      },

      signup: async (input) => {
        set({
          loading: true,
          error: null,
        })

        try {
          const result =
            await authService.signup(input)

          set({
            user: result.user,
            token: result.token,
            loading: false,
            initialized: true,
          })
        } catch (error) {
          set({
            loading: false,
            error: getErrorMessage(error),
          })

          throw error
        }
      },

      initialize: async () => {
        if (get().initialized || get().loading) {
          return
        }

        const token = get().token

        if (!token) {
          set({
            user: null,
            initialized: true,
          })
          return
        }

        set({
          loading: true,
          error: null,
        })

        try {
          const user =
            await authService.getCurrentUser(token)

          if (get().token !== token) return

          set({
            user,
            loading: false,
            initialized: true,
          })
        } catch (error) {
          if (get().token !== token) return

          if (
            axios.isAxiosError(error) &&
            error.response?.status === 401
          ) {
            get().logout()
            return
          }

          set({
            user: null,
            loading: false,
            initialized: false,
            error: getErrorMessage(error),
          })
        }
      },

      logout: () => {
        set({
          user: null,
          token: null,
          loading: false,
          initialized: true,
          error: null,
        })
      },

      clearError: () => {
        set({
          error: null,
        })
      },
    }),

    {
      name: 'krikbuzz-auth',

      storage: createJSONStorage(
        () => sessionStorage
      ),

      partialize: (state) => ({
        token: state.token,
      }),
    }
  )
)

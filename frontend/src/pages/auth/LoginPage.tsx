
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

import {
  Link,
  useNavigate,
} from 'react-router-dom'

import { LoaderCircle } from 'lucide-react'
import toast from 'react-hot-toast'

import AuthLayout from '../../components/auth/AuthLayout'
import AuthInput from '../../components/auth/AuthInput'

import {
  useAuthStore,
} from '../../stores/auth.store'

export default function LoginPage() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const {
    login,
    loading,
    error,
    clearError,
  } = useAuthStore()

  useEffect(() => {
    clearError()
  }, [clearError])

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    try {
      await login({
        email,
        password,
      })

      const user =
        useAuthStore.getState().user

      toast.success(
        `Welcome back, ${user?.name ?? 'fan'}!`
      )

      navigate(
        user?.role === 'admin'
          ? '/admin'
          : '/',
        { replace: true }
      )
    } catch {
      // Error is displayed from Zustand.
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to stay connected to the game."
    >
      <form
        onSubmit={handleSubmit}
        className="space-y-5"
      >
        {error && (
          <div
            role="alert"
            className="rounded-lg border
              border-red-500/30 bg-red-500/10
              p-3 text-sm text-red-300"
          >
            {error}
          </div>
        )}

        <AuthInput
          label="Email address"
          type="email"
          name="email"
          placeholder="you@example.com"
          autoComplete="email"
          value={email}
          onChange={(event) =>
            setEmail(event.target.value)
          }
          required
          disabled={loading}
        />

        <AuthInput
          label="Password"
          type="password"
          name="password"
          placeholder="Enter your password"
          autoComplete="current-password"
          value={password}
          onChange={(event) =>
            setPassword(event.target.value)
          }
          required
          disabled={loading}
        />

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center
            justify-center gap-2 rounded-xl
            bg-emerald-500 px-4 py-3
            font-semibold text-black
            hover:bg-emerald-400
            disabled:cursor-not-allowed
            disabled:opacity-60"
        >
          {loading && (
            <LoaderCircle
              size={18}
              className="animate-spin"
            />
          )}

          {loading ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      <p className="mt-6 text-center
        text-sm text-slate-400">

        New to Krikbuzz?{' '}

        <Link
          to="/signup"
          className="font-medium text-emerald-400
            hover:underline"
        >
          Create account
        </Link>
      </p>
    </AuthLayout>
  )
}

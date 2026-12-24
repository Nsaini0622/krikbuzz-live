
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

import {
  Link,
  useNavigate,
} from 'react-router-dom'

import {
  LoaderCircle,
  Check,
} from 'lucide-react'

import toast from 'react-hot-toast'

import AuthLayout from '../../components/auth/AuthLayout'
import AuthInput from '../../components/auth/AuthInput'

import {
  useAuthStore,
} from '../../stores/auth.store'

export default function SignupPage() {
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] =
    useState('')

  const [localError, setLocalError] =
    useState<string | null>(null)

  const {
    signup,
    loading,
    error,
    clearError,
  } = useAuthStore()

  useEffect(() => {
    clearError()
  }, [clearError])

  const validLength =
    password.length >= 8

  const validBytes =
    new TextEncoder().encode(password).length <= 72

  const passwordsMatch =
    password.length > 0 &&
    password === confirmPassword

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    setLocalError(null)

    if (!validLength || !validBytes) {
      setLocalError(
        'Password must contain at least 8 characters and no more than 72 bytes.'
      )
      return
    }

    if (!passwordsMatch) {
      setLocalError('Passwords do not match')
      return
    }

    try {
      await signup({
        name,
        email,
        password,
      })

      toast.success('Welcome to Krikbuzz Live!')

      navigate('/', {
        replace: true,
      })
    } catch {
      // Error is displayed from Zustand.
    }
  }

  return (
    <AuthLayout
      title="Join the game"
      subtitle="Predict, compete and connect with cricket fans."
    >
      <form
        onSubmit={handleSubmit}
        className="space-y-5"
      >
        {(localError || error) && (
          <div
            role="alert"
            className="rounded-lg border
              border-red-500/30 bg-red-500/10
              p-3 text-sm text-red-300"
          >
            {localError || error}
          </div>
        )}

        <AuthInput
          label="Full name"
          name="name"
          placeholder="Your full name"
          autoComplete="name"
          value={name}
          onChange={(event) =>
            setName(event.target.value)
          }
          minLength={2}
          maxLength={80}
          required
          disabled={loading}
        />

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
          placeholder="Create a password"
          autoComplete="new-password"
          value={password}
          onChange={(event) =>
            setPassword(event.target.value)
          }
          minLength={8}
          required
          disabled={loading}
        />

        <div className="space-y-1 text-xs">
          <p className={`flex items-center gap-2
            ${validLength
              ? 'text-emerald-400'
              : 'text-slate-400'}`}>
            <Check size={14} />
            At least 8 characters
          </p>

          <p className={`flex items-center gap-2
            ${validBytes
              ? 'text-slate-400'
              : 'text-red-400'}`}>
            <Check size={14} />
            Maximum 72 bytes
          </p>
        </div>

        <AuthInput
          label="Confirm password"
          type="password"
          name="confirmPassword"
          placeholder="Repeat your password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(event) =>
            setConfirmPassword(event.target.value)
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
            disabled:opacity-60"
        >
          {loading && (
            <LoaderCircle
              size={18}
              className="animate-spin"
            />
          )}

          {loading
            ? 'Creating account...'
            : 'Create account'}
        </button>
      </form>

      <p className="mt-6 text-center
        text-sm text-slate-400">

        Already a fan?{' '}

        <Link
          to="/login"
          className="font-medium text-emerald-400
            hover:underline"
        >
          Sign in
        </Link>
      </p>
    </AuthLayout>
  )
}

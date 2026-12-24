
import type { ReactNode } from 'react'

import {
  Navigate,
  Link,
} from 'react-router-dom'

import {
  LoaderCircle,
  ShieldAlert,
} from 'lucide-react'

import {
  useAuthStore,
} from '../../stores/auth.store'

import type {
  UserRole,
} from '../../types/auth'

interface Props {
  children: ReactNode
  roles?: UserRole[]
}

export default function ProtectedRoute({
  children,
  roles,
}: Props) {
  const {
    user,
    token,
    initialized,
    loading,
    error,
    initialize,
  } = useAuthStore()

  if (!initialized || loading) {
    return (
      <main className="flex min-h-screen
        flex-col items-center justify-center
        gap-4 px-5 text-slate-400">

        {error && !loading ? (
          <>
            <p role="alert">{error}</p>

            <button
              onClick={() => void initialize()}
              className="rounded-lg
                bg-emerald-500 px-4 py-2
                text-black"
            >
              Retry
            </button>
          </>
        ) : (
          <p
            role="status"
            className="flex items-center gap-2"
          >
            <LoaderCircle
              className="animate-spin"
              size={20}
            />

            Checking your session...
          </p>
        )}
      </main>
    )
  }

  if (!token || !user) {
    return <Navigate to="/login" replace />
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <main className="flex min-h-screen
        flex-col items-center justify-center
        gap-4 px-5 text-center">

        <ShieldAlert
          size={48}
          className="text-red-400"
        />

        <h1 className="text-2xl font-bold">
          Access denied
        </h1>

        <p className="text-slate-400">
          You do not have permission to view this page.
        </p>

        <Link
          to="/"
          className="text-emerald-400 underline"
        >
          Return to matches
        </Link>
      </main>
    )
  }

  return <>{children}</>
}

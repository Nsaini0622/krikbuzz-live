
import { useState } from 'react'

import {
  ShieldCheck,
  Play,
  LoaderCircle,
} from 'lucide-react'

import Navbar from '../components/layout/Navbar'

import {
  protectedApi,
} from '../services/protected-api'

import {
  getErrorMessage,
} from '../utils/error'

export default function AdminPage() {
  const [loading, setLoading] = useState(false)

  const [message, setMessage] =
    useState<string | null>(null)

  const [failed, setFailed] = useState(false)

  async function simulate() {
    setLoading(true)
    setMessage(null)
    setFailed(false)

    try {
      await protectedApi.post(
        '/matches/demo/simulate'
      )

      setMessage('Simulator request completed')
    } catch (error) {
      setFailed(true)
      setMessage(getErrorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-5xl
        px-5 py-10">

        <div className="mb-8 flex
          items-center gap-3">

          <ShieldCheck
            size={32}
            className="text-emerald-400"
          />

          <div>
            <h1 className="text-3xl font-bold">
              Admin dashboard
            </h1>

            <p className="mt-1 text-sm
              text-slate-400">
              Manage the Krikbuzz Live demo match.
            </p>
          </div>
        </div>

        <section className="rounded-2xl border
          border-white/10 bg-[#101820] p-6">

          <h2 className="text-xl font-semibold">
            Demo match simulator
          </h2>

          <p className="mb-6 mt-2 text-sm
            text-slate-400">
            Admin access is enabled. The actual
            simulator will be connected in Phase 3.
          </p>

          <button
            onClick={() => void simulate()}
            disabled={loading}
            className="flex items-center gap-2
              rounded-xl bg-emerald-500
              px-5 py-3 font-semibold text-black
              disabled:opacity-60"
          >
            {loading ? (
              <LoaderCircle
                size={18}
                className="animate-spin"
              />
            ) : (
              <Play size={18} />
            )}

            Test simulator access
          </button>

          {message && (
            <div
              role={failed ? 'alert' : 'status'}
              className={`mt-5 rounded-lg p-4
                text-sm ${
                  failed
                    ? 'bg-amber-500/10 text-amber-300'
                    : 'bg-emerald-500/10 text-emerald-300'
                }`}
            >
              {message}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}


import { useEffect, useState } from 'react'

import {
  Activity,
  Radio,
  Database,
  Server,
  Wifi,
  WifiOff,
  Trophy,
  ArrowUpRight,
} from 'lucide-react'

import {
  checkHealth,
  getMatches,
} from './services/api'

import {
  useWebSocket,
} from './hooks/useWebSocket'

interface Match {
  id: string
  name: string
  teamA: string
  teamB: string
  status: string
  runs: number
  wickets: number
  legalBalls: number
}

function App() {
  const [apiStatus, setApiStatus] =
    useState('checking')

  const [matches, setMatches] =
    useState<Match[]>([])

  const [loading, setLoading] =
    useState(true)

  const [error, setError] =
    useState<string | null>(null)

  const {
    status: socketStatus,
    lastMessage,
  } = useWebSocket('demo')

  useEffect(() => {
    let active = true

    async function loadData() {
      try {
        const health = await checkHealth()

        if (!active) return

        setApiStatus(health.status)

        const result = await getMatches()

        if (!active) return

        setMatches(result.matches ?? [])
        setError(null)
      } catch {
        if (!active) return

        setApiStatus('error')

        setError(
          'Unable to connect to the backend. ' +
          'Please check if the server is running.'
        )
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    void loadData()

    return () => {
      active = false
    }
  }, [])

  const services = [
    {
      name: 'REST API',
      status: apiStatus === 'ok'
        ? 'Operational'
        : apiStatus,

      icon: Server,
      online: apiStatus === 'ok',
    },
    {
      name: 'WebSocket',
      status: socketStatus,
      icon: Wifi,
      online: socketStatus === 'connected',
    },
    {
      name: 'PostgreSQL',
      status: loading
        ? 'Checking'
        : error
          ? 'Unavailable'
          : 'Connected',

      icon: Database,
      online: !loading && !error,
    },
  ]

  return (
    <div className="min-h-screen bg-[#090e14]">

      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-6xl
          items-center justify-between px-5 py-5">

          <div className="flex items-center gap-3">
            <div className="rounded-xl
              bg-emerald-500 p-2.5 text-black">
              <Activity size={23} />
            </div>

            <div>
              <h1 className="text-xl font-bold
                tracking-tight">
                Krikbuzz
                <span className="text-emerald-400">
                  {' '}Live
                </span>
              </h1>

              <p className="text-xs text-slate-400">
                Every ball. Every moment.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2
            text-xs text-slate-400">

            {socketStatus === 'connected' ? (
              <Wifi
                size={17}
                className="text-emerald-400"
              />
            ) : (
              <WifiOff size={17} />
            )}

            <span aria-live="polite">
              {socketStatus}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl
        px-5 py-10">

        <section className="mb-10">
          <div className="mb-4 inline-flex
            items-center gap-2 rounded-full
            border border-emerald-500/20
            bg-emerald-500/10 px-3 py-1.5
            text-xs text-emerald-400">

            <Radio size={14} />
            Development environment
          </div>

          <h2 className="text-3xl font-bold
            tracking-tight sm:text-5xl">
            The game never stops.
          </h2>

          <p className="mt-4 max-w-xl
            text-sm leading-relaxed text-slate-400
            sm:text-base">
            Your real-time cricket match centre
            with live scores, predictions,
            fan conversations and AI-powered
            match insights.
          </p>
        </section>

        <section className="mb-10">
          <h3 className="mb-4 text-lg font-semibold">
            System status
          </h3>

          <div className="grid gap-4 sm:grid-cols-3">

            {services.map((service) => {
              const Icon = service.icon

              return (
                <div
                  key={service.name}
                  className="rounded-2xl
                    border border-white/10
                    bg-[#101820] p-5"
                >
                  <div className="mb-4 flex
                    items-center justify-between">

                    <Icon
                      size={22}
                      className="text-slate-400"
                    />

                    <span
                      className={`h-2.5 w-2.5
                        rounded-full ${
                          service.online
                            ? 'bg-emerald-400'
                            : 'bg-amber-400'
                        }`}
                    />
                  </div>

                  <p className="text-sm text-slate-400">
                    {service.name}
                  </p>

                  <p className="mt-1 text-lg
                    font-semibold capitalize">
                    {service.status}
                  </p>
                </div>
              )
            })}
          </div>
        </section>

        <section className="mb-10">

          <div className="mb-4 flex
            items-center justify-between">

            <h3 className="flex items-center gap-2
              text-lg font-semibold">
              <Trophy
                size={20}
                className="text-emerald-400"
              />
              Live matches
            </h3>

            <span className="text-xs text-slate-400">
              Demo environment
            </span>
          </div>

          {loading && (
            <div
              role="status"
              className="animate-pulse rounded-2xl
                bg-slate-800 p-8 text-slate-400"
            >
              Loading matches...
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border
                border-red-500/30 bg-red-500/10
                p-4 text-sm text-red-300"
            >
              {error}

              <button
                onClick={() => window.location.reload()}
                className="ml-3 underline"
              >
                Retry
              </button>
            </div>
          )}

          {!loading && !error &&
            matches.length === 0 && (
              <p className="rounded-xl
                border border-white/10 p-6
                text-slate-400">
                No matches available.
              </p>
            )}

          {matches.map((match) => (
            <article
              key={match.id}
              className="mb-4 rounded-2xl
                border border-white/10
                bg-[#101820] p-6"
            >
              <div className="flex items-center
                justify-between">

                <span className="flex items-center
                  gap-2 text-xs font-medium
                  text-emerald-400">
                  <span className="h-2 w-2
                    rounded-full bg-emerald-400" />
                  {match.status}
                </span>

                <ArrowUpRight
                  size={18}
                  className="text-slate-500"
                />
              </div>

              <p className="mt-4 text-sm
                text-slate-400">
                T20 · Simulated match
              </p>

              <h4 className="mt-2 text-xl font-bold">
                {match.teamA} vs {match.teamB}
              </h4>

              <div className="mt-5 flex
                items-end justify-between">

                <div>
                  <p className="text-4xl font-bold
                    tabular-nums">
                    {match.runs}/{match.wickets}
                  </p>

                  <p className="mt-1 text-sm
                    text-slate-400">
                    {Math.floor(match.legalBalls / 6)}.
                    {match.legalBalls % 6} overs
                  </p>
                </div>

                <span className="text-xs
                  text-slate-400">
                  Match ID: {match.id}
                </span>
              </div>
            </article>
          ))}
        </section>

        <section className="rounded-2xl
          border border-white/10
          bg-[#101820] p-5">

          <h3 className="mb-3 font-semibold">
            WebSocket connection log
          </h3>

          <pre className="overflow-x-auto
            whitespace-pre-wrap break-all
            text-xs leading-relaxed
            text-emerald-400">

            {lastMessage
              ? JSON.stringify(
                  JSON.parse(lastMessage),
                  null,
                  2
                )
              : 'Waiting for server events...'}
          </pre>
        </section>
      </main>

      <footer className="border-t border-white/10
        py-6 text-center text-xs text-slate-500">

        Krikbuzz Live · Phase 1 Foundation
      </footer>
    </div>
  )
}

export default App

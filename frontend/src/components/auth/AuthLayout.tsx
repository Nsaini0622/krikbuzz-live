
import type { ReactNode } from 'react'
import { Activity, ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

interface Props {
  title: string
  subtitle: string
  children: ReactNode
}

export default function AuthLayout({
  title,
  subtitle,
  children,
}: Props) {
  return (
    <main className="flex min-h-screen
      items-center justify-center
      bg-[#090e14] px-4 py-10">

      <div className="w-full max-w-md">

        <Link
          to="/"
          className="mb-8 inline-flex items-center
            gap-2 text-sm text-slate-400
            hover:text-emerald-400"
        >
          <ArrowLeft size={16} />
          Back to matches
        </Link>

        <div className="mb-8 flex
          items-center justify-center gap-3">

          <div className="rounded-xl
            bg-emerald-500 p-3 text-black">
            <Activity size={25} />
          </div>

          <div>
            <h1 className="text-2xl font-bold">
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

        <section className="rounded-2xl border
          border-white/10 bg-[#101820] p-6
          sm:p-8">

          <h2 className="text-2xl font-bold">
            {title}
          </h2>

          <p className="mb-7 mt-2 text-sm
            text-slate-400">
            {subtitle}
          </p>

          {children}
        </section>
      </div>
    </main>
  )
}

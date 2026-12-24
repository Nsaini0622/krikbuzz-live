
import {
  Activity,
  LogOut,
  ShieldCheck,
} from 'lucide-react'

import {
  Link,
  useNavigate,
} from 'react-router-dom'

import toast from 'react-hot-toast'

import {
  useAuthStore,
} from '../../stores/auth.store'

export default function Navbar() {
  const navigate = useNavigate()

  const {
    user,
    logout,
    initialized,
  } = useAuthStore()

  function handleLogout() {
    logout()
    toast.success('Signed out successfully')
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-50
      border-b border-white/10
      bg-[#090e14]/95 backdrop-blur">

      <nav className="mx-auto flex max-w-6xl
        flex-wrap items-center justify-between
        gap-4 px-5 py-4">

        <Link
          to="/"
          className="flex items-center gap-3"
        >
          <div className="rounded-lg
            bg-emerald-500 p-2 text-black">
            <Activity size={22} />
          </div>

          <span className="text-lg font-bold">
            Krikbuzz
            <span className="text-emerald-400">
              {' '}Live
            </span>
          </span>
        </Link>

        <div className="flex flex-wrap
          items-center gap-3">

          {!initialized ? (
            <span className="text-xs text-slate-400">
              Checking session...
            </span>
          ) : user ? (
            <>
              <span className="text-sm text-slate-300">
                Hi, {user.name.split(' ')[0]}
              </span>

              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  className="flex items-center
                    gap-1 text-sm text-emerald-400"
                >
                  <ShieldCheck size={16} />
                  Admin
                </Link>
              )}

              <button
                onClick={handleLogout}
                className="flex items-center
                  gap-2 rounded-lg border
                  border-white/10 px-3 py-2
                  text-sm hover:bg-white/5"
              >
                <LogOut size={16} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm text-slate-300
                  hover:text-white"
              >
                Login
              </Link>

              <Link
                to="/signup"
                className="rounded-lg
                  bg-emerald-500 px-4 py-2
                  text-sm font-semibold text-black"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  )
}

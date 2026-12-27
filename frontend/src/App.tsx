
import { useEffect } from 'react'

import PWAUpdatePrompt
  from "./components/pwa/PWAUpdatePrompt";

import {
  BrowserRouter,
  Routes,
  Route,
  Link,
} from 'react-router-dom'

import { Toaster } from 'react-hot-toast'

import HomePage from './pages/HomePage'
import LoginPage from './pages/auth/LoginPage'
import SignupPage from './pages/auth/SignupPage'
import AdminPage from './pages/AdminPage'

import ProtectedRoute from './components/auth/ProtectedRoute'

import {
  useAuthStore,
} from './stores/auth.store'

function App() {
  const initialize =
    useAuthStore((state) => state.initialize)

  useEffect(() => {
    void initialize()
  }, [initialize])

  return (
    <BrowserRouter>

      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#101820',
            color: '#f8fafc',
            border: '1px solid #24303d',
          },
        }}
      />
      <PWAUpdatePrompt />

      <Routes>
        <Route
          path="/"
          element={<HomePage />}
        />

        <Route
          path="/login"
          element={<LoginPage />}
        />

        <Route
          path="/signup"
          element={<SignupPage />}
        />

        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="*"
          element={
            <main className="flex min-h-screen
              flex-col items-center
              justify-center gap-4">

              <h1 className="text-5xl font-bold">
                404
              </h1>

              <p className="text-slate-400">
                Page not found
              </p>

              <Link
                to="/"
                className="text-emerald-400 underline"
              >
                Return to matches
              </Link>
            </main>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App


import axios from 'axios'

export const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL || '/api',

  timeout: 10000,

  headers: {
    'Content-Type': 'application/json',
  },
})

export async function checkHealth() {
  const response = await api.get('/health')

  return response.data as {
    status: string
  }
}

export async function getMatches() {
  const response = await api.get('/matches')

  return response.data
}


export function createWebSocketUrl(
  matchId: string,
  since = 0
): string {
  const base =
    import.meta.env.VITE_WS_URL || '/ws'

  const url = new URL(
    base,
    window.location.origin
  )

  if (url.protocol === 'http:') {
    url.protocol = 'ws:'
  }

  if (url.protocol === 'https:') {
    url.protocol = 'wss:'
  }

  url.searchParams.set('matchId', matchId)
  url.searchParams.set('since', String(since))

  return url.toString()
}

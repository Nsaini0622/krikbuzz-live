
import type { Server } from 'http'
import { WebSocket, WebSocketServer } from 'ws'

interface MatchSocket extends WebSocket {
  matchId: string
  isAlive: boolean
}

const rooms = new Map<string, Set<MatchSocket>>()

export function broadcastToMatch(
  matchId: string,
  event: Record<string, unknown>
): void {
  const clients = rooms.get(matchId)

  if (!clients) return

  const message = JSON.stringify(event)

  for (const client of clients) {
    if (client.readyState !== WebSocket.OPEN) {
      continue
    }

    // Disconnect slow clients instead of
    // allowing an unlimited outgoing buffer.
    if (client.bufferedAmount > 1024 * 1024) {
      client.terminate()
      continue
    }

    client.send(message)
  }
}

export function initializeWebSocket(server: Server) {
  const wss = new WebSocketServer({
    server,
    path: '/ws',
    maxPayload: 16 * 1024,
  })

  wss.on('connection', (socket, request) => {
    const client = socket as MatchSocket

    const url = new URL(
      request.url ?? '/ws',
      'http://localhost'
    )

    const matchId = url.searchParams.get('matchId')
    const since = Number(
      url.searchParams.get('since') ?? '0'
    )

    if (
      matchId !== 'demo' ||
      !Number.isSafeInteger(since) ||
      since < 0
    ) {
      client.close(1008, 'Invalid match or sequence')
      return
    }

    client.matchId = matchId
    client.isAlive = true

    if (!rooms.has(matchId)) {
      rooms.set(matchId, new Set())
    }

    rooms.get(matchId)?.add(client)

    client.send(
      JSON.stringify({
        type: 'connected',
        matchId,
        since,
        message: 'Connected to Krikbuzz Live',
      })
    )

    console.log(
      `WebSocket connected: ${matchId}`
    )

    client.on('pong', () => {
      client.isAlive = true
    })

    client.on('error', (error) => {
      console.error('WebSocket error:', error.message)
    })

    client.on('close', () => {
      const room = rooms.get(matchId)

      room?.delete(client)

      if (room?.size === 0) {
        rooms.delete(matchId)
      }

      console.log(
        `WebSocket disconnected: ${matchId}`
      )
    })
  })

  const heartbeat = setInterval(() => {
    for (const socket of wss.clients) {
      const client = socket as MatchSocket

      if (!client.isAlive) {
        client.terminate()
        continue
      }

      client.isAlive = false
      client.ping()
    }
  }, 30000)

  wss.on('close', () => {
    clearInterval(heartbeat)
  })

  console.log('WebSocket hub initialized')

  return wss
}

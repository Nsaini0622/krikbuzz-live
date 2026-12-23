
import { useEffect, useState } from 'react'

import {
  createWebSocketUrl,
} from '../utils/websocket'

type ConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'error'

export function useWebSocket(matchId: string) {
  const [status, setStatus] =
    useState<ConnectionStatus>('connecting')

  const [lastMessage, setLastMessage] =
    useState<string | null>(null)

  useEffect(() => {
    let socket: WebSocket | null = null
    let stopped = false

    let reconnectTimer:
      | ReturnType<typeof setTimeout>
      | undefined

    let retryDelay = 1000

    function connect() {
      if (stopped) return

      setStatus('connecting')

      socket = new WebSocket(
        createWebSocketUrl(matchId)
      )

      socket.onopen = () => {
        if (stopped) return

        retryDelay = 1000
        setStatus('connected')
      }

      socket.onmessage = (event) => {
        if (stopped) return

        setLastMessage(String(event.data))
      }

      socket.onerror = () => {
        if (stopped) return

        setStatus('error')
      }

      socket.onclose = (event) => {
        if (stopped) return

        setStatus('disconnected')

        if (event.code === 1008) {
          return
        }

        reconnectTimer = setTimeout(
          connect,
          retryDelay
        )

        retryDelay = Math.min(
          retryDelay * 2,
          10000
        )
      }
    }

    connect()

    return () => {
      stopped = true

      clearTimeout(reconnectTimer)

      if (socket) {
        socket.onopen = null
        socket.onmessage = null
        socket.onerror = null
        socket.onclose = null

        socket.close()
      }
    }
  }, [matchId])

  return {
    status,
    lastMessage,
  }
}

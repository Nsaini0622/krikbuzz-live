
import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
} from 'vitest'

import { createServer } from 'http'
import type { AddressInfo } from 'net'

import {
  WebSocket,
  type WebSocketServer,
} from 'ws'

import {
  initializeWebSocket,
  broadcastToMatch,
} from '../src/websocket/hub'

const server = createServer()

let wss: WebSocketServer
let port: number

function connectClient() {
  return new Promise<WebSocket>((resolve, reject) => {
    const socket = new WebSocket(
      `ws://localhost:${port}/ws?matchId=demo&since=0`
    )

    socket.once('error', reject)

    socket.once('message', (data) => {
      const event = JSON.parse(data.toString())

      if (event.type !== 'connected') {
        socket.terminate()
        reject(new Error('Unexpected connection event'))
        return
      }

      resolve(socket)
    })
  })
}

describe('WebSocket hub', () => {
  beforeAll(async () => {
    wss = initializeWebSocket(server)

    await new Promise<void>((resolve) => {
      server.listen(0, () => resolve())
    })

    port = (server.address() as AddressInfo).port
  })

  afterAll(async () => {
    for (const client of wss.clients) {
      client.terminate()
    }

    await new Promise<void>((resolve) => {
      wss.close(() => resolve())
    })

    await new Promise<void>((resolve) => {
      server.close(() => resolve())
    })
  })

  it('accepts a valid demo connection', async () => {
    const client = await connectClient()

    expect(client.readyState)
      .toBe(WebSocket.OPEN)

    client.terminate()
  })

  it('broadcasts an event to multiple fans', async () => {
    const clients = await Promise.all([
      connectClient(),
      connectClient(),
      connectClient(),
    ])

    try {
      const messages = clients.map(
        (client) =>
          new Promise<Record<string, unknown>>(
            (resolve) => {
              client.once('message', (data) => {
                resolve(JSON.parse(data.toString()))
              })
            }
          )
      )

      broadcastToMatch('demo', {
        type: 'test',
        message: 'Hello fans',
      })

      const results = await Promise.all(messages)

      for (const result of results) {
        expect(result).toEqual({
          type: 'test',
          message: 'Hello fans',
        })
      }
    } finally {
      clients.forEach((client) => client.terminate())
    }
  })
})

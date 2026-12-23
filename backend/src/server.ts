
import { createServer } from 'http'

import app from './app'
import { env } from './config/env'

import {
  connectDatabase,
  disconnectDatabase,
} from './config/database'

import {
  initializeWebSocket,
} from './websocket/hub'

import {
  initializeDemoMatch,
} from './services/match.service'

async function startServer() {
  await connectDatabase()
  await initializeDemoMatch()

  const server = createServer(app)

  const wss = initializeWebSocket(server)

  server.listen(env.PORT, () => {
    console.log('')
    console.log('==============================')
    console.log('Krikbuzz Live API')
    console.log(`HTTP: http://localhost:${env.PORT}`)
    console.log(
      `WS: ws://localhost:${env.PORT}/ws`
    )
    console.log(`Environment: ${env.NODE_ENV}`)
    console.log('==============================')
  })

  let shuttingDown = false

  async function shutdown(signal: string) {
    if (shuttingDown) return

    shuttingDown = true

    console.log(`Received ${signal}. Shutting down...`)

    for (const client of wss.clients) {
      client.terminate()
    }

    wss.close()

    server.close(async () => {
      try {
        await disconnectDatabase()
        process.exit(0)
      } catch (error) {
        console.error(error)
        process.exit(1)
      }
    })

    setTimeout(() => {
      process.exit(1)
    }, 10000).unref()
  }

  process.on('SIGINT', () => {
    void shutdown('SIGINT')
  })

  process.on('SIGTERM', () => {
    void shutdown('SIGTERM')
  })
}

startServer().catch((error) => {
  console.error('Failed to start server:', error)
  process.exit(1)
})

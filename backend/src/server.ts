import { createServer } from "http";

import app from "./app";
import { env } from "./config/env";

import {
  connectDatabase,
  disconnectDatabase,
} from "./config/database";

import {
  initializeWebSocket,
  broadcastToMatch,
} from "./websocket/hub";

import {
  seedDemoMatch,
} from "./services/match.service";

import {
  configureSimulator,
  startSimulator,
  stopSimulator,
} from "./simulator/simulator.service";

async function startServer() {
  await connectDatabase();

  await seedDemoMatch();

  const server = createServer(app);

  const wss = initializeWebSocket(server);

  configureSimulator((matchId, event) => {
    broadcastToMatch(matchId, event);
  });

  server.listen(env.PORT, () => {
    console.log(
      `Server running on http://localhost:${env.PORT}`
    );

    if (env.NODE_ENV !== "test") {
      startSimulator();
    }
  });

  let shuttingDown = false;

  async function shutdown(signal: string) {
    if (shuttingDown) return;

    shuttingDown = true;

    console.log(
      `Received ${signal}. Shutting down...`
    );

    setTimeout(() => {
      process.exit(1);
    }, 10000).unref();

    try {
      const httpClosed = new Promise<void>(
        (resolve, reject) => {
          server.close((error) => {
            if (error) reject(error);
            else resolve();
          });
        }
      );

      const simulatorStopped = stopSimulator();

      for (const client of wss.clients) {
        client.terminate();
      }

      const wsClosed = new Promise<void>(
        (resolve, reject) => {
          wss.close((error) => {
            if (error) reject(error);
            else resolve();
          });
        }
      );

      await Promise.all([
        httpClosed,
        wsClosed,
        simulatorStopped,
      ]);

      await disconnectDatabase();

      console.log("Server stopped successfully");

      process.exit(0);
    } catch (error) {
      console.error("Shutdown error:", error);
      process.exit(1);
    }
  }

  process.on("SIGINT", () => {
    void shutdown("SIGINT");
  });

  process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
  });
}

startServer().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
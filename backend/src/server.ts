import { createServer } from "node:http";
import {
  startPushWorker,
  stopPushWorker,
} from "./notifications/push.queue";

import app from "./app";

import { env } from "./config/env";

import {
  connectDatabase,
  disconnectDatabase,
} from "./config/database";

import {
  connectRedis,
  disconnectRedis,
} from "./redis/client";

import {
  initializeEventBus,
  dispatchMatchEvent,
  closeEventBus,
} from "./redis/event-bus";

import {
  initializeWebSocket,
  disconnectAllMatchSockets,
} from "./websocket/hub";

import {
  seedDemoMatch,
} from "./services/match.service";

import {
  configureSimulator,
  startSimulator,
  stopSimulator,
} from "./simulator/simulator.service";

import {
  startAIWorker,
  stopAIWorker,
} from "./jobs/ai-worker";

import {
  closeAIQueue,
} from "./jobs/ai-job-queue";

import {
  startAIReconciliation,
  stopAIReconciliation,
} from "./jobs/reconciliation";

async function startServer() {
  await connectDatabase();

  await connectRedis();

  await seedDemoMatch();

  const server = createServer(app);

  const wss =
    initializeWebSocket(server);

  await initializeEventBus(() => {
    disconnectAllMatchSockets();
  });

  configureSimulator(
    dispatchMatchEvent
  );

  if (env.NODE_ENV !== "test") {
  await startAIWorker();

  await startPushWorker();

  startAIReconciliation();
}

  server.listen(env.PORT, () => {
    console.log(
      `[Server] ${env.INSTANCE_ID}`
    );

    console.log(
      `[Server] Port ${env.PORT}`
    );

    console.log(
      `[Server] Redis: ${env.REDIS_ENABLED}`
    );

    if (env.NODE_ENV !== "test") {
      startSimulator();
    }
  });

  let shuttingDown = false;

  async function shutdown(
    signal: string
  ) {
    if (shuttingDown) return;

    shuttingDown = true;

    console.log(
      `[Shutdown] ${signal}`
    );

    const timeout = setTimeout(() => {
      process.exit(1);
    }, 30000);

    timeout.unref();

    try {
      const httpClosed =
        new Promise<void>((resolve, reject) => {
          server.close(error => {
            if (error) {
              reject(error);
            } else {
              resolve();
            }
          });
        });

      disconnectAllMatchSockets();

      await stopSimulator();

      await stopAIReconciliation();

      await stopAIWorker();

      await stopPushWorker();

      await closeAIQueue();

      await closeEventBus();

      await new Promise<void>(
        resolve => {
          wss.close(() => resolve());
        }
      );

      await httpClosed;

      await disconnectRedis();

      await disconnectDatabase();

      clearTimeout(timeout);

      process.exit(0);
    } catch (error) {
      console.error(
        "[Shutdown]",
        error
      );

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

startServer().catch(error => {
  console.error(
    "[Startup failed]",
    error
  );

  process.exit(1);
});
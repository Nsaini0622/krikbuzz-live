import {
  beforeAll,
  afterAll,
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
} from "vitest";

import {
  createServer,
  type Server,
} from "http";

import type {
  AddressInfo,
} from "net";

import {
  WebSocket,
  type WebSocketServer,
} from "ws";

import {
  performance,
} from "node:perf_hooks";

import app from "../src/app";

import {
  prisma,
} from "../src/config/database";

import {
  seedDemoMatch,
} from "../src/services/match.service";

import {
  generateNextBall,
} from "../src/services/ball.service";

import {
  initializeWebSocket,
  broadcastToMatch,
} from "../src/websocket/hub";

interface Message {
  type: string;
  seq?: number;
  lastSeq?: number;
  [key: string]: unknown;
}

interface ReceivedMessage {
  message: Message;
  receivedAt: number;
}

interface TestClient {
  socket: WebSocket;
  messages: ReceivedMessage[];
}

let server: Server;
let wss: WebSocketServer;
let port: number;

const clients: TestClient[] = [];

function sleep(ms: number) {
  return new Promise<void>(
    (resolve) => setTimeout(resolve, ms)
  );
}

async function waitFor(
  condition: () => boolean,
  timeout = 5000
) {
  const started = performance.now();

  while (!condition()) {
    if (
      performance.now() - started >
      timeout
    ) {
      throw new Error(
        "Timed out waiting for message"
      );
    }

    await sleep(5);
  }
}

async function connectClient(
  since = 0
): Promise<TestClient> {
  const socket = new WebSocket(
    `ws://127.0.0.1:${port}/ws?matchId=demo&since=${since}`
  );

  const client: TestClient = {
    socket,
    messages: [],
  };

  clients.push(client);

  socket.on("message", (data) => {
    client.messages.push({
      message: JSON.parse(
        data.toString()
      ),

      receivedAt: performance.now(),
    });
  });

  await new Promise<void>(
    (resolve, reject) => {
      socket.once("open", resolve);
      socket.once("error", reject);
    }
  );

  return client;
}

async function waitForReplay(
  client: TestClient
) {
  await waitFor(() =>
    client.messages.some(
      (entry) =>
        entry.message.type ===
        "replay_complete"
    )
  );
}

function getSequences(
  client: TestClient
): number[] {
  return client.messages
    .filter(
      (entry) =>
        entry.message.type === "ball"
    )
    .map(
      (entry) =>
        entry.message.seq as number
    );
}

async function createBall() {
  const ball = await generateNextBall(
    "demo",
    () => 0.5
  );

  broadcastToMatch("demo", ball);

  return ball;
}

async function closeClient(
  client: TestClient
) {
  if (
    client.socket.readyState ===
    WebSocket.CLOSED
  ) {
    return;
  }

  await new Promise<void>((resolve) => {
    client.socket.once(
      "close",
      () => resolve()
    );

    client.socket.terminate();
  });
}

beforeAll(async () => {
  const databaseUrl =
    process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL missing"
    );
  }

  const url = new URL(databaseUrl);

  if (
    url.hostname !== "localhost" ||
    url.pathname !== "/krikbuzz_test"
  ) {
    throw new Error(
      "Unsafe test database"
    );
  }

  server = createServer(app);

  wss = initializeWebSocket(server);

  await new Promise<void>(
    (resolve) => {
      server.listen(
        0,
        "127.0.0.1",
        resolve
      );
    }
  );

  port = (
    server.address() as AddressInfo
  ).port;
});

beforeEach(async () => {
  await prisma.match.deleteMany({
    where: {
      id: "demo",
    },
  });

  await seedDemoMatch();
});

afterEach(async () => {
  await Promise.all(
    clients.map(closeClient)
  );

  clients.length = 0;
});

afterAll(async () => {
  await Promise.all(
    clients.map(closeClient)
  );

  if (wss) {
    for (const socket of wss.clients) {
      socket.terminate();
    }

    await new Promise<void>(
      (resolve) => {
        wss.close(() => resolve());
      }
    );
  }

  if (server) {
    await new Promise<void>(
      (resolve) => {
        server.close(() => resolve());
      }
    );
  }

  const databaseUrl =
    process.env.DATABASE_URL;

  if (databaseUrl) {
    const url = new URL(databaseUrl);

    if (
      url.hostname === "localhost" &&
      url.pathname === "/krikbuzz_test"
    ) {
      await prisma.match.deleteMany({
        where: {
          id: "demo",
        },
      });
    }
  }

  await prisma.$disconnect();
});

describe(
  "Phase 4 WebSocket architecture",
  () => {
    it(
      "connects and completes empty replay",
      async () => {
        const client =
          await connectClient();

        await waitForReplay(client);

        expect(
          client.messages.map(
            (entry) =>
              entry.message.type
          )
        ).toEqual([
          "connected",
          "replay_start",
          "replay_complete",
        ]);
      }
    );

    it(
      "receives a committed live ball",
      async () => {
        const client =
          await connectClient();

        await waitForReplay(client);

        await createBall();

        await waitFor(
          () =>
            getSequences(client)
              .length === 1
        );

        expect(
          getSequences(client)
        ).toEqual([1]);
      }
    );

    it(
      "replays missed balls in order",
      async () => {
        for (let i = 0; i < 5; i++) {
          await createBall();
        }

        const client =
          await connectClient(2);

        await waitForReplay(client);

        expect(
          getSequences(client)
        ).toEqual([3, 4, 5]);
      }
    );

    it(
      "replays missed balls before new live deliveries",
      async () => {
        for (let i = 0; i < 5; i++) {
          await createBall();
        }

        const client =
          await connectClient(2);

        await waitForReplay(client);

        await createBall();

        await waitFor(
          () =>
            getSequences(client)
              .length === 4
        );

        expect(
          getSequences(client)
        ).toEqual([3, 4, 5, 6]);

        const replayEnd =
          client.messages.findIndex(
            (entry) =>
              entry.message.type ===
              "replay_complete"
          );

        const liveBall =
          client.messages.findIndex(
            (entry) =>
              entry.message.seq === 6
          );

        expect(liveBall)
          .toBeGreaterThan(replayEnd);
      }
    );

    it(
      "does not duplicate broadcast balls",
      async () => {
        const client =
          await connectClient();

        await waitForReplay(client);

        const ball =
          await createBall();

        broadcastToMatch(
          "demo",
          ball
        );

        await createBall();

        await waitFor(
          () =>
            getSequences(client)
              .includes(2)
        );

        expect(
          getSequences(client)
        ).toEqual([1, 2]);
      }
    );

    it(
      "recovers after disconnect",
      async () => {
        const first =
          await connectClient();

        await waitForReplay(first);

        await createBall();
        await createBall();

        await waitFor(
          () =>
            getSequences(first)
              .length === 2
        );

        await closeClient(first);

        await createBall();
        await createBall();
        await createBall();

        const second =
          await connectClient(2);

        await waitForReplay(second);

        expect(
          getSequences(second)
        ).toEqual([3, 4, 5]);
      }
    );

    it(
      "rejects a cursor ahead of database",
      async () => {
        const client =
          await connectClient(999);

        await waitFor(() =>
          client.messages.some(
            (entry) =>
              entry.message.type ===
              "resync_required"
          )
        );

        expect(
          client.messages.some(
            (entry) =>
              entry.message.reset ===
              true
          )
        ).toBe(true);
      }
    );

    it(
      "detects a live sequence gap",
      async () => {
        const client =
          await connectClient();

        await waitForReplay(client);

        broadcastToMatch("demo", {
          type: "ball",
          matchId: "demo",
          seq: 3,
        });

        await waitFor(() =>
          client.messages.some(
            (entry) =>
              entry.message.type ===
              "resync_required"
          )
        );

        expect(
          getSequences(client)
        ).toEqual([]);
      }
    );

    it(
      "preserves order while generation overlaps replay",
      async () => {
        for (let i = 0; i < 10; i++) {
          await createBall();
        }

        const connecting =
          connectClient(0);

        const generating =
          (async () => {
            for (
              let i = 0;
              i < 5;
              i++
            ) {
              await createBall();
            }
          })();

        const client =
          await connecting;

        await generating;
        await waitForReplay(client);

        await waitFor(
          () =>
            getSequences(client)
              .length === 15
        );

        expect(
          getSequences(client)
        ).toEqual(
          Array.from(
            { length: 15 },
            (_, i) => i + 1
          )
        );
      },
      20000
    );

    it(
      "responds to WebSocket heartbeat ping",
      async () => {
        const client =
          await connectClient();

        await waitForReplay(client);

        const serverSocket =
          Array.from(wss.clients)[0];

        const pong =
          new Promise<void>(
            (resolve) => {
              serverSocket.once(
                "pong",
                () => resolve()
              );
            }
          );

        serverSocket.ping();

        await Promise.race([
          pong,

          sleep(2000).then(() => {
            throw new Error(
              "Heartbeat pong timeout"
            );
          }),
        ]);
      }
    );

    it(
      "delivers 10 balls to 50 clients within 1 second per ball",
      async () => {
        const connectedClients =
          await Promise.all(
            Array.from(
              { length: 50 },
              () => connectClient()
            )
          );

        await Promise.all(
          connectedClients.map(
            waitForReplay
          )
        );

        const latencies: number[] = [];

        for (
          let i = 1;
          i <= 10;
          i++
        ) {
          const ball =
            await generateNextBall(
              "demo",
              () => 0.5
            );

          const sentAt =
            performance.now();

          broadcastToMatch(
            "demo",
            ball
          );

          await waitFor(
            () =>
              connectedClients.every(
                (client) =>
                  getSequences(client)
                    .includes(ball.seq)
              ),
            1000
          );

          for (
            const client of
            connectedClients
          ) {
            const received =
              client.messages.find(
                (entry) =>
                  entry.message.type ===
                    "ball" &&
                  entry.message.seq ===
                    ball.seq
              );

            expect(received)
              .toBeDefined();

            const latency =
              received!.receivedAt -
              sentAt;

            latencies.push(latency);

            expect(latency)
              .toBeLessThanOrEqual(1000);
          }
        }

        for (
          const client of
          connectedClients
        ) {
          expect(
            getSequences(client)
          ).toEqual([
            1, 2, 3, 4, 5,
            6, 7, 8, 9, 10,
          ]);
        }

        const sorted =
          [...latencies].sort(
            (a, b) => a - b
          );

        const average =
          latencies.reduce(
            (sum, value) =>
              sum + value,
            0
          ) / latencies.length;

        const p95 =
          sorted[
            Math.ceil(
              sorted.length * 0.95
            ) - 1
          ];

        const maximum =
          sorted[sorted.length - 1];

        console.table({
          clients: 50,
          balls: 10,
          expectedDeliveries: 500,
          actualDeliveries:
            latencies.length,

          averageMs:
            average.toFixed(2),

          p95Ms:
            p95.toFixed(2),

          maxMs:
            maximum.toFixed(2),
        });

        expect(
          latencies.length
        ).toBe(500);
      },
      30000
    );
  }
);
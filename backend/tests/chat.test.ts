import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll,
  vi,
} from "vitest";

import request from "supertest";

import {
  createServer,
  type Server,
} from "node:http";

import type {
  AddressInfo,
} from "node:net";

import WebSocket, {
  type WebSocketServer,
} from "ws";

vi.mock(
  "../src/ai/moderation.service",
  () => ({
    moderateChatMessage: vi.fn(
      async (text: string) => {
        if (text === "ABUSE_TEST") {
          return {
            allowed: false,
            category: "harassment",
          };
        }

        return {
          allowed: true,
          category: "safe",
        };
      }
    ),
  })
);

import app from "../src/app";

import {
  prisma,
} from "../src/config/database";

import {
  seedDemoMatch,
} from "../src/services/match.service";

import {
  generateToken,
} from "../src/utils/jwt";

import {
  hashPassword,
} from "../src/utils/password";

import {
  ApiError,
} from "../src/utils/api-error";

import {
  chatRateLimiter,
} from "../src/chat/chat-rate-limiter";

import {
  moderateChatMessage,
} from "../src/ai/moderation.service";

import {
  initializeWebSocket,
} from "../src/websocket/hub";

const MATCH_ID = "demo";

const EMAIL_A = "phase7-fan-a@example.test";
const EMAIL_B = "phase7-fan-b@example.test";

let userA: string;
let userB: string;

let tokenA: string;
let tokenB: string;

let server: Server;
let wss: WebSocketServer;
let baseUrl: string;

const clients = new Set<WebSocket>();

function assertTestDatabase() {
  const url = new URL(
    process.env.DATABASE_URL ?? ""
  );

  if (
    url.hostname !== "localhost" ||
    url.pathname !== "/krikbuzz_test"
  ) {
    throw new Error(
      "Chat tests require krikbuzz_test database"
    );
  }
}

function postMessage(
  text: string,
  token = tokenA
) {
  return request(app)
    .post(`/api/matches/${MATCH_ID}/chat`)
    .set("Authorization", `Bearer ${token}`)
    .send({ text });
}

function waitForEvent(
  socket: WebSocket,
  type: string
): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      cleanup();

      reject(
        new Error(
          `WebSocket timeout: ${type}`
        )
      );
    }, 5000);

    function cleanup() {
      clearTimeout(timeout);

      socket.off("message", onMessage);
    }

    function onMessage(data: Buffer) {
      const event = JSON.parse(
        data.toString()
      );

      if (event.type === type) {
        cleanup();
        resolve(event);
      }
    }

    socket.on("message", onMessage);
  });
}

describe("Fan chat integration", () => {
  beforeAll(async () => {
    assertTestDatabase();

    await seedDemoMatch();

    await prisma.user.deleteMany({
      where: {
        email: {
          in: [EMAIL_A, EMAIL_B],
        },
      },
    });

    const passwordHash =
      await hashPassword("Cricket@12345");

    const first = await prisma.user.create({
      data: {
        name: "Chat Fan A",
        email: EMAIL_A,
        passwordHash,
        role: "FAN",
      },
    });

    const second = await prisma.user.create({
      data: {
        name: "Chat Fan B",
        email: EMAIL_B,
        passwordHash,
        role: "FAN",
      },
    });

    userA = first.id;
    userB = second.id;

    tokenA = generateToken(userA);
    tokenB = generateToken(userB);

    server = createServer(app);

    wss = initializeWebSocket(server);

    await new Promise<void>((resolve) => {
      server.listen(
        0,
        "127.0.0.1",
        resolve
      );
    });

    const address =
      server.address() as AddressInfo;

    baseUrl =
      `ws://127.0.0.1:${address.port}`;
  });

  beforeEach(async () => {
    assertTestDatabase();

    chatRateLimiter.reset();

    vi.mocked(
      moderateChatMessage
    ).mockClear();

    await prisma.chatMessage.deleteMany({
      where: {
        matchId: MATCH_ID,
      },
    });
  });

  afterAll(async () => {
    for (const client of clients) {
      client.terminate();
    }

    if (wss) {
      for (const client of wss.clients) {
        client.terminate();
      }

      await new Promise<void>((resolve) => {
        wss.close(() => resolve());
      });
    }

    if (server) {
      await new Promise<void>((resolve) => {
        server.close(() => resolve());
      });
    }

    assertTestDatabase();

    await prisma.user.deleteMany({
      where: {
        email: {
          in: [EMAIL_A, EMAIL_B],
        },
      },
    });

    await prisma.$disconnect();
  });

  it("returns empty chat history", async () => {
    const response = await request(app)
      .get("/api/matches/demo/chat");

    expect(response.status).toBe(200);

    expect(response.body.messages).toEqual([]);
  });

  it("requires authentication", async () => {
    const response = await request(app)
      .post("/api/matches/demo/chat")
      .send({
        text: "Hello",
      });

    expect(response.status).toBe(401);
  });

  it("rejects invalid tokens", async () => {
    const response = await postMessage(
      "Hello",
      "invalid-token"
    );

    expect(response.status).toBe(401);
  });

  it("rejects empty messages", async () => {
    const response =
      await postMessage("   ");

    expect(response.status).toBe(400);
  });

  it("rejects oversized messages", async () => {
    const response = await postMessage(
      "a".repeat(301)
    );

    expect(response.status).toBe(400);
  });

  it("rejects unsupported control characters", async () => {
    const response = await postMessage(
      "Hello\u0000world"
    );

    expect(response.status).toBe(400);
  });

  it("rejects spoofed user fields", async () => {
    const response = await request(app)
      .post("/api/matches/demo/chat")
      .set(
        "Authorization",
        `Bearer ${tokenA}`
      )
      .send({
        text: "Hello",
        userId: userB,
      });

    expect(response.status).toBe(400);
  });

  it("rejects unknown matches", async () => {
    const response = await request(app)
      .post("/api/matches/unknown/chat")
      .set(
        "Authorization",
        `Bearer ${tokenA}`
      )
      .send({
        text: "Hello",
      });

    expect(response.status).toBe(404);
  });

  it("persists approved messages", async () => {
    const response = await postMessage(
      "What a brilliant six!"
    );

    expect(response.status).toBe(201);

    const saved =
      await prisma.chatMessage.findUnique({
        where: {
          id: response.body.message.id,
        },
      });

    expect(saved?.userId).toBe(userA);

    expect(saved?.text).toBe(
      "What a brilliant six!"
    );
  });

  it("does not expose private user fields", async () => {
    const response =
      await postMessage("Great match");

    expect(response.status).toBe(201);

    expect(
      Object.keys(
        response.body.message.user
      ).sort()
    ).toEqual(["id", "name"]);
  });

  it("returns 422 for abusive messages", async () => {
    const response =
      await postMessage("ABUSE_TEST");

    expect(response.status).toBe(422);

    const count =
      await prisma.chatMessage.count({
        where: {
          text: "ABUSE_TEST",
        },
      });

    expect(count).toBe(0);
  });

  it("fails closed when moderation is unavailable", async () => {
    vi.mocked(
      moderateChatMessage
    ).mockRejectedValueOnce(
      new ApiError(
        503,
        "Moderation unavailable"
      )
    );

    const response =
      await postMessage("Hello");

    expect(response.status).toBe(503);

    expect(
      await prisma.chatMessage.count({
        where: {
          matchId: MATCH_ID,
        },
      })
    ).toBe(0);
  });

  it("allows five messages and rejects the sixth", async () => {
    for (let i = 0; i < 5; i++) {
      const response =
        await postMessage(`Message ${i}`);

      expect(response.status).toBe(201);
    }

    const response =
      await postMessage("Message six");

    expect(response.status).toBe(429);
  });

  it("counts abusive attempts toward rate limit", async () => {
    for (let i = 0; i < 5; i++) {
      const response =
        await postMessage("ABUSE_TEST");

      expect(response.status).toBe(422);
    }

    const response =
      await postMessage("Hello");

    expect(response.status).toBe(429);
  });

  it("applies independent limits per user", async () => {
    for (let i = 0; i < 5; i++) {
      await postMessage(`Message ${i}`);
    }

    const response = await postMessage(
      "Second user",
      tokenB
    );

    expect(response.status).toBe(201);
  });

  it("enforces concurrent rate limits", async () => {
    const responses = await Promise.all(
      Array.from(
        { length: 6 },
        (_, i) =>
          postMessage(`Concurrent ${i}`)
      )
    );

    expect(
      responses.filter(
        (response) =>
          response.status === 201
      )
    ).toHaveLength(5);

    expect(
      responses.filter(
        (response) =>
          response.status === 429
      )
    ).toHaveLength(1);
  });

  it("returns persisted chat history", async () => {
    await postMessage("First");
    await postMessage("Second", tokenB);

    const response = await request(app)
      .get("/api/matches/demo/chat");

    expect(response.status).toBe(200);

    expect(
      response.body.messages
    ).toHaveLength(2);
  });

  it("paginates history without duplicates", async () => {
    for (let i = 0; i < 3; i++) {
      await postMessage(`History ${i}`);
    }

    const first = await request(app)
      .get("/api/matches/demo/chat")
      .query({ limit: 2 });

    expect(first.body.hasMore).toBe(true);

    const second = await request(app)
      .get("/api/matches/demo/chat")
      .query({
        limit: 2,
        before: first.body.nextCursor,
      });

    expect(second.status).toBe(200);

    const ids = [
      ...first.body.messages,
      ...second.body.messages,
    ].map((message) => message.id);

    expect(ids).toHaveLength(3);

    expect(new Set(ids).size).toBe(3);
  });

  it("broadcasts messages to two WebSocket clients", async () => {
    const match =
      await prisma.match.findUniqueOrThrow({
        where: {
          id: MATCH_ID,
        },
      });

    const url =
      `${baseUrl}/ws?matchId=demo` +
      `&since=${match.lastSeq}`;

    const first = new WebSocket(url);
    const second = new WebSocket(url);

    clients.add(first);
    clients.add(second);

    try {
      await Promise.all([
        waitForEvent(
          first,
          "replay_complete"
        ),
        waitForEvent(
          second,
          "replay_complete"
        ),
      ]);

      const eventA = waitForEvent(
        first,
        "chat_message"
      );

      const eventB = waitForEvent(
        second,
        "chat_message"
      );

      const response =
        await postMessage("Live chat test");

      expect(response.status).toBe(201);

      const events = await Promise.all([
        eventA,
        eventB,
      ]);

      for (const event of events) {
        expect(event.matchId).toBe("demo");

        expect(event.message).toMatchObject({
          id: response.body.message.id,
          text: "Live chat test",
        });

        expect(event).not.toHaveProperty(
          "seq"
        );
      }
    } finally {
      first.terminate();
      second.terminate();

      clients.delete(first);
      clients.delete(second);
    }
  });

  it("recovers missed messages through history", async () => {
    await postMessage("Before disconnect");

    const before = await request(app)
      .get("/api/matches/demo/chat");

    await postMessage(
      "During disconnect",
      tokenB
    );

    const after = await request(app)
      .get("/api/matches/demo/chat");

    const known = new Set(
      before.body.messages.map(
        (message: { id: string }) =>
          message.id
      )
    );

    const missed =
      after.body.messages.filter(
        (message: { id: string }) =>
          !known.has(message.id)
      );

    expect(missed).toHaveLength(1);

    expect(missed[0].text).toBe(
      "During disconnect"
    );
  });
});
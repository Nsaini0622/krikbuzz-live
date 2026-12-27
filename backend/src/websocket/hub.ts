import type { Server } from "http";

import {
  WebSocket,
  WebSocketServer,
} from "ws";

import {
  getLatestSequence,
  getReplayBatch,
} from "../services/replay.service";

interface BallMessage {
  type: "ball";
  seq: number;
  matchId: string;
  [key: string]: unknown;
}

interface MatchSocket extends WebSocket {
  matchId: string;
  isAlive: boolean;
  replaying: boolean;
  lastSentSeq: number;
  pending: Map<number, BallMessage>;
}

const rooms = new Map<
  string,
  Set<MatchSocket>
>();

const MAX_BUFFER_BYTES = 1024 * 1024;
const MAX_PENDING_BALLS = 5000;
const HEARTBEAT_INTERVAL = 30000;

// Phase 9 - Sequence recovery configuration
const SEQUENCE_CHECK_INTERVAL = 5000;

let sequenceCheckRunning = false;

// Phase 9 - Disconnect all connected clients
export function disconnectAllMatchSockets() {
  for (const sockets of rooms.values()) {
    for (const socket of sockets) {
      socket.terminate();
    }
  }
}

// Phase 9 - Verify persistent database sequences
export async function verifyLiveSequences() {
  if (sequenceCheckRunning) {
    return;
  }

  sequenceCheckRunning = true;

  try {
    for (const [matchId, sockets] of rooms) {
      const latest = await getLatestSequence(
        matchId
      );

      if (latest === null) {
        continue;
      }

      for (const socket of sockets) {
        if (
          socket.readyState !== WebSocket.OPEN ||
          socket.replaying
        ) {
          continue;
        }

        if (latest > socket.lastSentSeq) {
          console.warn(
            `[WS] Sequence recovery required: ` +
            `match=${matchId}, ` +
            `client=${socket.lastSentSeq}, ` +
            `database=${latest}`
          );

          sendMessage(socket, {
            type: "resync_required",
            expected: socket.lastSentSeq + 1,
            latest,
            reason: "Missing persistent deliveries",
          });

          socket.close(
            1013,
            "Sequence recovery required"
          );
        }
      }
    }
  } finally {
    sequenceCheckRunning = false;
  }
}

function isBallMessage(
  payload: unknown
): payload is BallMessage {
  if (
    typeof payload !== "object" ||
    payload === null
  ) {
    return false;
  }

  const message = payload as Record<
    string,
    unknown
  >;

  return (
    message.type === "ball" &&
    typeof message.matchId === "string" &&
    typeof message.seq === "number" &&
    Number.isSafeInteger(message.seq) &&
    message.seq > 0
  );
}

function sendMessage(
  client: MatchSocket,
  payload: unknown
): boolean {
  if (
    client.readyState !== WebSocket.OPEN
  ) {
    return false;
  }

  try {
    const message = JSON.stringify(payload);

    if (typeof message !== "string") {
      return false;
    }

    const bytes = Buffer.byteLength(message);

    if (
      client.bufferedAmount + bytes >
      MAX_BUFFER_BYTES
    ) {
      client.terminate();
      return false;
    }

    client.send(message);

    return true;
  } catch {
    client.terminate();
    return false;
  }
}

function sendBall(
  client: MatchSocket,
  ball: BallMessage
): boolean {
  // Prevent duplicate delivery
  if (ball.seq <= client.lastSentSeq) {
    return true;
  }

  // Prevent out-of-order delivery
  if (
    ball.seq !== client.lastSentSeq + 1
  ) {
    sendMessage(client, {
      type: "resync_required",
      expected: client.lastSentSeq + 1,
      received: ball.seq,
    });

    client.close(
      1013,
      "Sequence gap detected"
    );

    return false;
  }

  const sent = sendMessage(client, ball);

  if (sent) {
    client.lastSentSeq = ball.seq;
  }

  return sent;
}

function addToRoom(client: MatchSocket) {
  if (!rooms.has(client.matchId)) {
    rooms.set(
      client.matchId,
      new Set()
    );
  }

  rooms.get(client.matchId)?.add(client);
}

function removeFromRoom(
  client: MatchSocket
) {
  const room = rooms.get(client.matchId);

  room?.delete(client);

  if (room?.size === 0) {
    rooms.delete(client.matchId);
  }

  client.pending.clear();
}

export function broadcastToMatch(
  matchId: string,
  payload: unknown
) {
  const clients = rooms.get(matchId);

  if (!clients) return;

  for (const client of clients) {
    if (
      client.readyState !== WebSocket.OPEN
    ) {
      continue;
    }

    // Broadcast chat, leaderboard,
    // commentary and summary events
    if (!isBallMessage(payload)) {
      sendMessage(client, payload);
      continue;
    }

    if (payload.matchId !== matchId) {
      continue;
    }

    if (
      payload.seq <= client.lastSentSeq
    ) {
      continue;
    }

    // Buffer live balls during replay
    if (client.replaying) {
      client.pending.set(
        payload.seq,
        payload
      );

      if (
        client.pending.size >
        MAX_PENDING_BALLS
      ) {
        client.terminate();
      }

      continue;
    }

    sendBall(client, payload);
  }
}

async function replayMissedBalls(
  client: MatchSocket
) {
  // Client is already subscribed to the room.
  // Live deliveries are being buffered.

  const latest = await getLatestSequence(
    client.matchId
  );

  if (
    client.readyState !== WebSocket.OPEN
  ) {
    return;
  }

  if (latest === null) {
    client.close(1008, "Match not found");
    return;
  }

  if (client.lastSentSeq > latest) {
    sendMessage(client, {
      type: "resync_required",
      reason: "Cursor ahead of database",
      reset: true,
      latest,
    });

    client.close(
      1008,
      "Invalid sequence cursor"
    );

    return;
  }

  if (
    !sendMessage(client, {
      type: "replay_start",
      matchId: client.matchId,
      since: client.lastSentSeq,
      until: latest,
    })
  ) {
    return;
  }

  // Replay persistent database records
  while (client.lastSentSeq < latest) {
    if (
      client.readyState !== WebSocket.OPEN
    ) {
      return;
    }

    const balls = await getReplayBatch(
      client.matchId,
      client.lastSentSeq,
      latest
    );

    if (balls.length === 0) {
      throw new Error(
        "Persistent sequence gap detected"
      );
    }

    for (const ball of balls) {
      if (!isBallMessage(ball)) {
        throw new Error(
          "Invalid replay ball"
        );
      }

      if (!sendBall(client, ball)) {
        return;
      }
    }
  }

  // No await between draining pending
  // messages and switching to live.
  const pendingBalls = Array.from(
    client.pending.values()
  ).sort((a, b) => a.seq - b.seq);

  for (const ball of pendingBalls) {
    if (!sendBall(client, ball)) {
      return;
    }
  }

  client.pending.clear();

  if (
    !sendMessage(client, {
      type: "replay_complete",
      matchId: client.matchId,
      lastSeq: client.lastSentSeq,
    })
  ) {
    return;
  }

  client.replaying = false;

  console.log(
    `[WS] Replay complete: ` +
    `${client.matchId}, ` +
    `seq=${client.lastSentSeq}`
  );
}

export function initializeWebSocket(
  server: Server
) {
  const wss = new WebSocketServer({
    server,
    path: "/ws",
    maxPayload: 16 * 1024,
    perMessageDeflate: false,
  });

  wss.on(
    "connection",
    (socket, request) => {
      const client =
        socket as MatchSocket;

      const url = new URL(
        request.url ?? "/ws",
        "http://localhost"
      );

      const matchId =
        url.searchParams.get("matchId");

      const rawSince =
        url.searchParams.get("since") ??
        "0";

      const since = Number(rawSince);

      if (
        matchId !== "demo" ||
        !/^\d+$/.test(rawSince) ||
        !Number.isSafeInteger(since) ||
        since < 0
      ) {
        client.close(
          1008,
          "Invalid match or sequence"
        );

        return;
      }

      client.matchId = matchId;
      client.isAlive = true;
      client.replaying = true;
      client.lastSentSeq = since;
      client.pending = new Map();

      client.on("pong", () => {
        client.isAlive = true;
      });

      client.on("error", (error) => {
        console.error(
          "[WS] Error:",
          error.message
        );
      });

      client.on("close", () => {
        removeFromRoom(client);
      });

      // Subscribe BEFORE database query
      addToRoom(client);

      if (
        !sendMessage(client, {
          type: "connected",
          matchId,
          since,
          message:
            "Connected to Krikbuzz Live",
        })
      ) {
        return;
      }

      void replayMissedBalls(
        client
      ).catch((error) => {
        console.error(
          "[WS] Replay failed:",
          error
        );

        sendMessage(client, {
          type: "error",
          message:
            "Unable to replay deliveries",
        });

        client.close(
          1011,
          "Replay failed"
        );
      });
    }
  );

  // Existing heartbeat mechanism
  const heartbeat = setInterval(() => {
    for (const socket of wss.clients) {
      const client =
        socket as MatchSocket;

      if (
        client.readyState !==
        WebSocket.OPEN
      ) {
        continue;
      }

      if (!client.isAlive) {
        client.terminate();
        continue;
      }

      client.isAlive = false;

      try {
        client.ping();
      } catch {
        client.terminate();
      }
    }
  }, HEARTBEAT_INTERVAL);

  heartbeat.unref();

  // Phase 9 - Automatic sequence verification
  const sequenceTimer = setInterval(() => {
    void verifyLiveSequences()
      .catch(error => {
        console.error(
          "[WS] Sequence check failed:",
          error
        );
      });
  }, SEQUENCE_CHECK_INTERVAL);

  sequenceTimer.unref();

  // Cleanup all background timers
  wss.on("close", () => {
    clearInterval(heartbeat);
    clearInterval(sequenceTimer);
  });

  console.log(
    "WebSocket hub initialized"
  );

  console.log(
    "[WS] Sequence recovery enabled (5000ms)"
  );

  return wss;
}
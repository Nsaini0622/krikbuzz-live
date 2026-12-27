import WebSocket from "ws";
import assert from "node:assert/strict";

const CLIENT_COUNT = Number(
  process.env.CLIENT_COUNT || 50
);

const TARGET_BALLS = Number(
  process.env.TARGET_BALLS || 10
);

const MAX_SPREAD_MS = 1000;

const endpoints = [
  "ws://localhost:5001/ws",
  "ws://localhost:5002/ws",
];

const clients = [];

const deliveries = new Map();

let completed = 0;
let measuring = false;

const completedSequences = [];

let resolveTest;
let rejectTest;

const finished = new Promise(
  (resolve, reject) => {
    resolveTest = resolve;
    rejectTest = reject;
  }
);

async function getLatestSeq() {
  const response = await fetch(
    "http://localhost:5000/api/matches/demo"
  );

  assert.ok(
    response.ok,
    "Match API unavailable"
  );

  const data = await response.json();

  return data.match.lastSeq;
}

function recordBall(
  clientId,
  message
) {
  if (!measuring) return;

  let records =
    deliveries.get(message.seq);

  if (!records) {
    records = new Map();

    deliveries.set(
      message.seq,
      records
    );
  }

  if (records.has(clientId)) {
    rejectTest(
      new Error(
        `Duplicate ball ${message.seq} ` +
        `for client ${clientId}`
      )
    );

    return;
  }

  records.set(
    clientId,
    performance.now()
  );

  if (
    records.size === CLIENT_COUNT
  ) {
    const times = [
      ...records.values(),
    ];

    const spread =
      Math.max(...times) -
      Math.min(...times);

    completedSequences.push({
      seq: message.seq,
      spread,
    });

    completed++;

    console.log(
      `Ball #${message.seq}: ` +
      `${records.size}/${CLIENT_COUNT} clients, ` +
      `spread ${spread.toFixed(2)}ms`
    );

    if (completed >= TARGET_BALLS) {
      resolveTest();
    }
  }
}

function connectClient(
  id,
  since
) {
  return new Promise(
    (resolve, reject) => {
      const endpoint =
        endpoints[id % endpoints.length];

      const socket = new WebSocket(
        `${endpoint}?matchId=demo&since=${since}`
      );

      clients.push(socket);

      let lastSeq = since;
      let ready = false;

      const timeout = setTimeout(() => {
        reject(
          new Error(
            `Client ${id} replay timeout`
          )
        );
      }, 15000);

      socket.on("message", raw => {
        const message = JSON.parse(
          raw.toString()
        );

        if (message.type === "ball") {
          if (
            message.seq !== lastSeq + 1
          ) {
            const error = new Error(
              `Client ${id}: expected ` +
              `${lastSeq + 1}, got ` +
              `${message.seq}`
            );

            reject(error);
            rejectTest(error);
            return;
          }

          lastSeq = message.seq;

          if (ready) {
            recordBall(id, message);
          }
        }

        if (
          message.type === "replay_complete"
        ) {
          assert.equal(
            message.lastSeq,
            lastSeq
          );

          ready = true;

          clearTimeout(timeout);

          resolve();
        }
      });

      socket.on("error", error => {
        clearTimeout(timeout);
        reject(error);
        rejectTest(error);
      });

      socket.on("close", () => {
        clearTimeout(timeout);

        if (!ready) {
          reject(
            new Error(
              `Client ${id} disconnected`
            )
          );
        }
      });
    }
  );
}

async function main() {
  const since =
    await getLatestSeq();

  console.log(
    `Connecting ${CLIENT_COUNT} clients`
  );

  await Promise.all(
    Array.from(
      { length: CLIENT_COUNT },
      (_, id) =>
        connectClient(id, since)
    )
  );

  console.log(
    "All clients ready"
  );

  measuring = true;

  const timeout = setTimeout(() => {
    rejectTest(
      new Error(
        "Load test timed out"
      )
    );
  }, 120000);

  try {
    await finished;

    const samples =
      completedSequences.map(
        item => item.spread
      );

    const max = Math.max(...samples);

    const average =
      samples.reduce(
        (sum, value) => sum + value,
        0
      ) / samples.length;

    const sorted = [...samples].sort(
      (a, b) => a - b
    );

    const p95 = sorted[
      Math.ceil(sorted.length * 0.95) - 1
    ];

    assert.ok(
      max <= MAX_SPREAD_MS,
      `Spread exceeded ${MAX_SPREAD_MS}ms`
    );

    const sequences =
      completedSequences.map(
        item => item.seq
      );

    for (
      let i = 1;
      i < sequences.length;
      i++
    ) {
      assert.equal(
        sequences[i],
        sequences[i - 1] + 1,
        "Incomplete shared ball sequence"
      );
    }

    console.log("\nLOAD TEST PASSED");

    console.table({
      clients: CLIENT_COUNT,
      completeBalls: completed,
      deliveries:
        CLIENT_COUNT * completed,
      averageSpreadMs:
        average.toFixed(2),
      p95SpreadMs:
        p95.toFixed(2),
      maxSpreadMs:
        max.toFixed(2),
    });
  } finally {
    clearTimeout(timeout);
  }
}

main()
  .catch(error => {
    console.error(
      "LOAD TEST FAILED",
      error
    );

    process.exitCode = 1;
  })
  .finally(() => {
    for (const socket of clients) {
      socket.terminate();
    }
  });
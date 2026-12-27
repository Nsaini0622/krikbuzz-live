
import assert from "node:assert/strict";

const BASE_URL =
  process.env.API_BASE_URL ||
  "http://localhost:5000";

const results = [];

async function request(path, options = {}) {
  const response = await fetch(
    `${BASE_URL}${path}`,
    {
      ...options,
      headers: {
        Accept: "application/json",
        ...options.headers,
      },
      signal: AbortSignal.timeout(15000),
    }
  );

  const contentType =
    response.headers.get("content-type") || "";

  const body = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  return {
    status: response.status,
    headers: response.headers,
    body,
  };
}

async function check(name, callback) {
  const start = performance.now();

  try {
    await callback();

    results.push({
      test: name,
      status: "PASS",
      duration: `${(
        performance.now() - start
      ).toFixed(2)} ms`,
    });
  } catch (error) {
    results.push({
      test: name,
      status: "FAIL",
      duration: `${(
        performance.now() - start
      ).toFixed(2)} ms`,
    });

    console.error(
      `[FAIL] ${name}: ${error.message}`
    );
  }
}

await check("Health endpoint", async () => {
  const response = await request("/api/health");

  assert.equal(response.status, 200);
  assert.equal(response.body.status, "ok");
});

await check("Readiness endpoint", async () => {
  const response = await request("/api/ready");

  assert.equal(response.status, 200);
});

await check("Match list", async () => {
  const response = await request("/api/matches");

  assert.equal(response.status, 200);

  const matches = Array.isArray(response.body)
    ? response.body
    : response.body.matches;

  assert.ok(Array.isArray(matches));

  assert.ok(
    matches.some((match) => match.id === "demo")
  );
});

await check("Demo match snapshot", async () => {
  const response = await request(
    "/api/matches/demo"
  );

  assert.equal(response.status, 200);

  const match =
    response.body.match || response.body;

  assert.equal(match.id, "demo");

  assert.ok(
    Number.isSafeInteger(match.lastSeq)
  );

  assert.ok(match.lastSeq >= 0);
  assert.ok(match.runs >= 0);
  assert.ok(match.wickets >= 0);
  assert.ok(match.wickets <= 10);
  assert.ok(match.legalBalls >= 0);
  assert.ok(match.legalBalls <= 120);
});

await check("Recent balls endpoint", async () => {
  const response = await request(
    "/api/matches/demo/recent-balls"
  );

  assert.equal(response.status, 200);

  const balls = Array.isArray(response.body)
    ? response.body
    : response.body.balls;

  assert.ok(Array.isArray(balls));
});

await check("Ball replay contract", async () => {
  const snapshot = await request(
    "/api/matches/demo"
  );

  const match =
    snapshot.body.match || snapshot.body;

  const since = Math.max(
    0,
    match.lastSeq - 20
  );

  const response = await request(
    `/api/matches/demo/balls?since=${since}`
  );

  assert.equal(response.status, 200);

  const balls = response.body.balls;

  assert.ok(Array.isArray(balls));

  let previousSeq = since;

  for (const ball of balls) {
    assert.equal(ball.matchId, "demo");
    assert.equal(ball.seq, previousSeq + 1);

    previousSeq = ball.seq;
  }
});

await check("Scorecard endpoint", async () => {
  const response = await request(
    "/api/matches/demo/scorecard"
  );

  assert.equal(response.status, 200);

  const scorecard = response.body.scorecard;

  assert.ok(scorecard);
  assert.ok(Array.isArray(scorecard.innings));
});

await check("Prediction window", async () => {
  const response = await request(
    "/api/matches/demo/predictions/window"
  );

  assert.equal(response.status, 200);
});

await check("Leaderboard endpoint", async () => {
  const response = await request(
    "/api/matches/demo/leaderboard"
  );

  assert.equal(response.status, 200);
});

await check("Chat history", async () => {
  const response = await request(
    "/api/matches/demo/chat"
  );

  assert.equal(response.status, 200);
});

await check("Innings summaries", async () => {
  const response = await request(
    "/api/matches/demo/summaries"
  );

  assert.equal(response.status, 200);
});

await check("Push public key", async () => {
  const response = await request(
    "/api/push/public-key"
  );

  assert.equal(response.status, 200);

  assert.equal(
    typeof response.body.enabled,
    "boolean"
  );

  if (response.body.enabled) {
    assert.equal(
      typeof response.body.publicKey,
      "string"
    );
  }

  assert.equal(
    response.body.privateKey,
    undefined
  );
});

await check("Unknown match returns 404", async () => {
  const response = await request(
    "/api/matches/nonexistent-match"
  );

  assert.equal(response.status, 404);
});

await check("Protected predictions", async () => {
  const response = await request(
    "/api/matches/demo/predictions/me"
  );

  assert.equal(response.status, 401);
});

await check("Protected simulator", async () => {
  const response = await request(
    "/api/matches/demo/simulate",
    { method: "POST" }
  );

  assert.equal(response.status, 401);
});

await check("Protected chat submission", async () => {
  const response = await request(
    "/api/matches/demo/chat",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: "Test message",
      }),
    }
  );

  assert.equal(response.status, 401);
});

await check("Invalid login payload", async () => {
  const response = await request(
    "/api/auth/login",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    }
  );

  assert.equal(response.status, 400);
});

await check("Unknown API route", async () => {
  const response = await request(
    "/api/unknown-route"
  );

  assert.equal(response.status, 404);
});

console.table(results);

const failed = results.filter(
  (result) => result.status === "FAIL"
);

console.log(
  `\n${results.length - failed.length}/${results.length} API checks passed`
);

if (failed.length > 0) {
  process.exitCode = 1;
}

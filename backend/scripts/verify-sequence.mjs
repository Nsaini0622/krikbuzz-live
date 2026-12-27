
import assert from "node:assert/strict";

const BASE_URL =
  process.env.API_BASE_URL ||
  "http://localhost:5000";

const SAMPLE_SIZE = Number(
  process.env.SAMPLE_SIZE || 100
);

async function get(path) {
  const response = await fetch(
    `${BASE_URL}${path}`,
    {
      signal: AbortSignal.timeout(15000),
    }
  );

  assert.equal(response.status, 200);

  return response.json();
}

const snapshot = await get(
  "/api/matches/demo"
);

const match = snapshot.match || snapshot;

const since = Math.max(
  0,
  match.lastSeq - SAMPLE_SIZE
);

const response = await get(
  `/api/matches/demo/balls?since=${since}`
);

const balls = response.balls;

assert.ok(Array.isArray(balls));

assert.ok(
  balls.length > 0,
  "No deliveries available for verification"
);

let previous = null;
let checked = 0;

const stats = {
  legal: 0,
  illegal: 0,
  wides: 0,
  noBalls: 0,
  wickets: 0,
  inningsTransitions: 0,
  cycleTransitions: 0,
};

for (const ball of balls) {
  assert.equal(ball.matchId, "demo");

  assert.ok(Number.isSafeInteger(ball.seq));
  assert.ok(ball.seq > 0);

  assert.ok(ball.batterRuns >= 0);
  assert.ok(ball.extraRuns >= 0);

  assert.equal(
    ball.totalRuns,
    ball.batterRuns + ball.extraRuns,
    `Incorrect total runs at seq ${ball.seq}`
  );

  assert.ok(ball.scoreAfter >= 0);

  assert.ok(
    ball.wicketsAfter >= 0 &&
    ball.wicketsAfter <= 10
  );

  assert.ok(
    ball.legalBallsAfter >= 0 &&
    ball.legalBallsAfter <= 120
  );

  if (ball.isLegal) {
    stats.legal++;
  } else {
    stats.illegal++;
  }

  if (ball.extraType === "WIDE") {
    stats.wides++;

    assert.equal(ball.isLegal, false);
    assert.ok(ball.extraRuns >= 1);
    assert.equal(ball.batterRuns, 0);
  }

  if (ball.extraType === "NO_BALL") {
    stats.noBalls++;

    assert.equal(ball.isLegal, false);
    assert.ok(ball.extraRuns >= 1);
  }

  if (ball.isWicket) {
    stats.wickets++;
  }

  if (previous) {
    assert.equal(
      ball.seq,
      previous.seq + 1,
      "Missing or duplicate sequence"
    );

    const sameInnings =
      ball.cycle === previous.cycle &&
      ball.innings === previous.innings;

    if (sameInnings) {
      assert.equal(
        ball.scoreAfter,
        previous.scoreAfter + ball.totalRuns,
        `Score mismatch at seq ${ball.seq}`
      );

      assert.equal(
        ball.legalBallsAfter,
        previous.legalBallsAfter +
          (ball.isLegal ? 1 : 0),
        `Legal-ball mismatch at seq ${ball.seq}`
      );

      assert.equal(
        ball.wicketsAfter,
        previous.wicketsAfter +
          (ball.isWicket ? 1 : 0),
        `Wicket mismatch at seq ${ball.seq}`
      );
    } else {
      stats.inningsTransitions++;

      if (ball.cycle !== previous.cycle) {
        stats.cycleTransitions++;

        assert.equal(
          ball.cycle,
          previous.cycle + 1
        );

        assert.equal(ball.innings, 1);
      } else {
        assert.equal(previous.innings, 1);
        assert.equal(ball.innings, 2);
      }

      assert.equal(
        ball.scoreAfter,
        ball.totalRuns
      );

      assert.equal(
        ball.legalBallsAfter,
        ball.isLegal ? 1 : 0
      );

      assert.equal(
        ball.wicketsAfter,
        ball.isWicket ? 1 : 0
      );
    }
  }

  previous = ball;
  checked++;
}

console.table(stats);

console.log(
  `PASS: ${checked} deliveries verified`
);

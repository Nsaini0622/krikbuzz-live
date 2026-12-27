import { env } from "../config/env";

import {
  enqueueWicketNotification,
} from "../notifications/push.queue";


import {
  ApiError,
} from "../utils/api-error";

import {
  generateCoordinatedBall,
} from "../scaling/simulator-guard";

import {
  acquireOrRenewLeadership,
  releaseLeadership,
} from "../scaling/leader-lock";

import {
  queueBallCommentary,
} from "../ai/commentary.service";

import {
  queueInningsSummary,
} from "../ai/innings-summary.service";

import {
  enqueueCommentary,
  enqueueInningsSummary,
} from "../jobs/ai-job-queue";

type Publisher = (
  matchId: string,
  event: unknown
) => void | Promise<void>;

let publisher: Publisher = () => {};

let timer:
  | ReturnType<typeof setInterval>
  | null = null;

let running = false;
let leader = false;

let queue: Promise<unknown> =
  Promise.resolve();

export function configureSimulator(
  publish: Publisher
) {
  publisher = publish;
}

async function safePublish(
  matchId: string,
  event: unknown
) {
  try {
    await publisher(matchId, event);
  } catch (error) {
    console.error(
      "[Simulator] Publish failed",
      error
    );
  }
}

async function processBall(
  matchId: string,
  automatic: boolean
) {
  const ball =
    await generateCoordinatedBall(
      matchId,
      automatic
    );

  if (!ball) {
    return null;
  }

  // Ball is already committed in PostgreSQL.
  await safePublish(matchId, ball);

  // Phase 10 - Wicket push notifications
if (ball.isWicket) {
  void enqueueWicketNotification(
    ball.id
  ).catch(error => {
    console.error(
      "[Push] Enqueue failed",
      error
    );
  });
}

  const inningsCompleted =
    ball.match?.inningsCompleted === true;

  const overCompleted =
    ball.isLegal &&
    ball.legalBallsAfter % 6 === 0;

  if (
    overCompleted ||
    inningsCompleted
  ) {
    await safePublish(matchId, {
      type: "leaderboard_updated",
      matchId,
      lastSeq: ball.seq,
      cycle: ball.cycle,
      innings: ball.innings,
      over: ball.over,
    });
  }

  if (env.REDIS_ENABLED) {
    // Do not delay the live ball feed
    // while waiting for AI processing.
    void enqueueCommentary(ball.id)
      .catch(error => {
        console.error(
          "[AI Queue] Commentary enqueue failed",
          error
        );
      });

    if (inningsCompleted) {
      void enqueueInningsSummary(
        matchId,
        ball.cycle,
        ball.innings
      ).catch(error => {
        console.error(
          "[AI Queue] Summary enqueue failed",
          error
        );
      });
    }
  } else {
    queueBallCommentary(
      ball.id,
      (id, event) => {
        void safePublish(id, event);
      }
    );

    if (inningsCompleted) {
      queueInningsSummary(
        matchId,
        ball.cycle,
        ball.innings,
        (id, event) => {
          void safePublish(id, event);
        }
      );
    }
  }

  console.log(
    `[Simulator:${env.INSTANCE_ID}] ` +
    `#${ball.seq} | ` +
    `Cycle ${ball.cycle} | ` +
    `Innings ${ball.innings} | ` +
    `${ball.scoreAfter}/${ball.wicketsAfter}`
  );

  return ball;
}

function enqueueSimulation(
  matchId: string,
  automatic: boolean
) {
  const task = queue.then(() =>
    processBall(matchId, automatic)
  );

  queue = task.catch(() => {});

  return task;
}

export async function simulateBall(
  matchId = "demo"
) {
  const ball = await enqueueSimulation(
    matchId,
    false
  );

  if (!ball) {
    throw new ApiError(
      409,
      "Simulator busy"
    );
  }

  return ball;
}

export function startSimulator() {
  if (
    timer ||
    !env.SIMULATOR_ENABLED
  ) {
    return;
  }

  async function tick() {
    if (running) {
      return;
    }

    running = true;

    try {
      const ownsLease =
        await acquireOrRenewLeadership();

      if (!ownsLease) {
        if (leader) {
          console.log(
            "[Simulator] Leadership lost"
          );
        }

        leader = false;
        return;
      }

      if (!leader) {
        console.log(
          `[Simulator] Leader: ${env.INSTANCE_ID}`
        );
      }

      leader = true;

      await enqueueSimulation(
        env.MATCH_ID,
        true
      );
    } catch (error) {
      leader = false;

      console.error(
        "[Simulator]",
        error
      );
    } finally {
      running = false;
    }
  }

  void tick();

  timer = setInterval(
    () => void tick(),
    env.BALL_INTERVAL_MS
  );
}

export async function stopSimulator() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }

  while (running) {
    await new Promise(resolve =>
      setTimeout(resolve, 50)
    );
  }

  await queue;

  try {
    await releaseLeadership();
  } catch (error) {
    console.error(
      "[Simulator] Release failed",
      error
    );
  }

  leader = false;
}
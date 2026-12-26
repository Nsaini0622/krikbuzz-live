import { env } from "../config/env";

import {
  generateNextBall,
} from "../services/ball.service";

import {
  queueBallCommentary,
} from "../ai/commentary.service";

import {
  queueInningsSummary,
} from "../ai/innings-summary.service";

type BallEvent = Awaited<
  ReturnType<typeof generateNextBall>
>;

type Publisher = (
  matchId: string,
  event: unknown
) => void;

let publisher: Publisher = () => {};

let timer: ReturnType<typeof setInterval> | null = null;

let running = false;

let queue: Promise<unknown> = Promise.resolve();

export function configureSimulator(
  publish: Publisher
): void {
  publisher = publish;
}

export function simulateBall(
  matchId = "demo"
): Promise<BallEvent> {
  const task = queue.then(async () => {
    const ball = await generateNextBall(matchId);

    try {
      // Broadcast live ball immediately.
      publisher(matchId, ball);

      // Phase 6: Leaderboard updates.
      const overCompleted =
        ball.isLegal &&
        ball.legalBallsAfter % 6 === 0;

      const inningsCompleted =
        ball.match?.inningsCompleted === true;

      if (overCompleted || inningsCompleted) {
        publisher(matchId, {
          type: "leaderboard_updated",
          matchId,
          lastSeq: ball.seq,
          cycle: ball.cycle,
          innings: ball.innings,
          over: ball.over,
        });
      }
    } catch (error) {
      console.error(
        "[Simulator] Broadcast failed:",
        error
      );
    }

    // Phase 8: Background AI commentary.
    queueBallCommentary(
      ball.id,
      (id, event) => {
        publisher(id, event);
      }
    );

    // Phase 8: Completed innings summary.
    if (ball.match?.inningsCompleted === true) {
      queueInningsSummary(
        matchId,
        ball.cycle,
        ball.innings,
        (id, event) => {
          publisher(id, event);
        }
      );
    }

    return ball;
  });

  // Keep queue running even if a task fails.
  queue = task.catch(() => undefined);

  return task;
}

export function startSimulator(): void {
  if (timer !== null) {
    return;
  }

  const tick = async () => {
    if (running) {
      return;
    }

    running = true;

    try {
      const ball = await simulateBall(
        env.MATCH_ID
      );

      console.log(
        `[Simulator] #${ball.seq} | ` +
        `Cycle ${ball.cycle} | ` +
        `Innings ${ball.innings} | ` +
        `${ball.batter} | ` +
        `${ball.scoreAfter}/${ball.wicketsAfter} ` +
        `(${ball.overs} overs)`
      );
    } catch (error) {
      console.error(
        "[Simulator] Ball generation failed:",
        error
      );
    } finally {
      running = false;
    }
  };

  void tick();

  timer = setInterval(
    () => void tick(),
    env.BALL_INTERVAL_MS
  );

  console.log(
    `[Simulator] Started with interval ` +
    `${env.BALL_INTERVAL_MS}ms`
  );
}

export async function stopSimulator(): Promise<void> {
  if (timer !== null) {
    clearInterval(timer);
    timer = null;
  }

  await queue;

  console.log("[Simulator] Stopped");
}
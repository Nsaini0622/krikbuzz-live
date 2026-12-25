
import { env } from "../config/env";
import {
  generateNextBall,
} from "../services/ball.service";

type BallEvent = Awaited<
  ReturnType<typeof generateNextBall>
>;

// Phase 6: Leaderboard update event
type LeaderboardEvent = {
  type: "leaderboard_updated";
  matchId: string;
  lastSeq: number;
  cycle: number;
  innings: number;
  over: number;
};

// Support both ball and leaderboard events
type Publisher = (
  matchId: string,
  event: BallEvent | LeaderboardEvent
) => void;

let publisher: Publisher = () => {};

let timer: ReturnType<typeof setInterval> | null =
  null;

let running = false;

let queue: Promise<unknown> = Promise.resolve();

export function configureSimulator(
  publish: Publisher
) {
  publisher = publish;
}

export function simulateBall(matchId = "demo") {
  // Serialize timer and admin-triggered deliveries.
  const task = queue.then(async () => {
    const event = await generateNextBall(matchId);

    // Publish only after the database commit.
    try {
      publisher(matchId, event);

      // Phase 6: Check whether the over is completed.
      const overCompleted =
        event.isLegal &&
        event.legalBallsAfter % 6 === 0;

      const inningsCompleted =
        event.match?.inningsCompleted === true;

      // Notify clients to refresh the leaderboard.
      if (overCompleted || inningsCompleted) {
        publisher(matchId, {
          type: "leaderboard_updated",
          matchId,
          lastSeq: event.seq,
          cycle: event.cycle,
          innings: event.innings,
          over: event.over,
        });
      }
    } catch (error) {
      console.error(
        "[Simulator] Broadcast failed:",
        error
      );
    }

    return event;
  });

  // A failed delivery must not permanently break the queue.
  queue = task.catch(() => undefined);

  return task;
}

export function startSimulator() {
  if (timer) return;

  const tick = async () => {
    if (running) return;

    running = true;

    try {
      const ball = await simulateBall(env.MATCH_ID);

      console.log(
        `[Simulator] #${ball.seq} | ` +
        `Cycle ${ball.cycle} | ` +
        `Innings ${ball.innings} | ` +
        `${ball.batter} | ` +
        `${ball.scoreAfter}/${ball.wicketsAfter} ` +
        `(${ball.overs})`
      );
    } catch (error) {
      console.error(
        "[Simulator] Delivery failed:",
        error
      );
    } finally {
      running = false;
    }
  };

  void tick();

  timer = setInterval(() => {
    void tick();
  }, env.BALL_INTERVAL_MS);

  console.log(
    `[Simulator] Started at ${env.BALL_INTERVAL_MS}ms`
  );
}

export async function stopSimulator() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }

  await queue;

  console.log("[Simulator] Stopped");
}

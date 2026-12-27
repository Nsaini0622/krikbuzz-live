import { prisma } from "../config/database";
import { env } from "../config/env";

import {
  enqueueCommentary,
  enqueueInningsSummary,
} from "./ai-job-queue";

let timer:
  | ReturnType<typeof setInterval>
  | null = null;

let running = false;

let currentTask: Promise<void> | null = null;

export async function reconcileAIJobs() {
  if (
    !env.REDIS_ENABLED ||
    running
  ) {
    return;
  }

  running = true;

  try {
    const recentBalls =
      await prisma.ball.findMany({
        where: {
          matchId: env.MATCH_ID,

          createdAt: {
            gte: new Date(
              Date.now() - 60 * 60 * 1000
            ),
          },

          OR: [
            { commentarySource: null },
            { commentarySource: "template" },
          ],
        },

        orderBy: {
          seq: "desc",
        },

        take: 200,

        select: {
          id: true,
        },
      });

    for (const ball of recentBalls) {
      await enqueueCommentary(ball.id);
    }

    const innings =
      await prisma.innings.findMany({
        where: {
          matchId: env.MATCH_ID,
          completed: true,
        },

        orderBy: [
          { cycle: "desc" },
          { number: "desc" },
        ],

        take: 20,
      });

    for (const item of innings) {
      const summary =
        await prisma.inningsSummary.findUnique({
          where: {
            matchId_cycle_innings: {
              matchId: item.matchId,
              cycle: item.cycle,
              innings: item.number,
            },
          },

          select: {
            id: true,
          },
        });

      if (!summary) {
        await enqueueInningsSummary(
          item.matchId,
          item.cycle,
          item.number
        );
      }
    }
  } finally {
    running = false;
  }
}

export function startAIReconciliation() {
  if (
    !env.REDIS_ENABLED ||
    timer
  ) {
    return;
  }

  function tick() {
    if (currentTask) return;

    currentTask = reconcileAIJobs()
      .catch(error => {
        console.error(
          "[AI Reconciliation]",
          error
        );
      })
      .finally(() => {
        currentTask = null;
      });
  }

  tick();

  timer = setInterval(
    tick,
    30000
  );

  timer.unref();
}

export async function stopAIReconciliation() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }

  await currentTask;
}
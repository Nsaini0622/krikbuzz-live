import { Queue } from "bullmq";

import Redis from "ioredis";

import { env } from "../config/env";

export const AI_QUEUE_NAME =
  "krikbuzz-ai-jobs";

export type AIJob =
  | {
      type: "commentary";
      ballId: string;
    }
  | {
      type: "summary";
      matchId: string;
      cycle: number;
      innings: number;
    };

let connection: Redis | null = null;

let queue: Queue<AIJob> | null = null;

export function getAIQueue() {
  if (!queue) {
    connection = new Redis(
      env.REDIS_URL,
      {
        maxRetriesPerRequest: 2,
      }
    );

    connection.on("error", error => {
      console.error(
        "[AI Queue Redis]",
        error.message
      );
    });

    queue = new Queue<AIJob>(
      AI_QUEUE_NAME,
      {
        connection,

        defaultJobOptions: {
          attempts: 4,

          backoff: {
            type: "exponential",
            delay: 2000,
          },

          removeOnComplete: {
            age: 86400,
            count: 10000,
          },

          removeOnFail: {
            age: 604800,
            count: 10000,
          },
        },
      }
    );
  }

  return queue;
}

export async function enqueueCommentary(
  ballId: string
) {
  await getAIQueue().add(
    "commentary",
    {
      type: "commentary",
      ballId,
    },
    {
      jobId: `commentary-${ballId}`,
    }
  );
}

export async function enqueueInningsSummary(
  matchId: string,
  cycle: number,
  innings: number
) {
  await getAIQueue().add(
    "summary",
    {
      type: "summary",
      matchId,
      cycle,
      innings,
    },
    {
      jobId:
        `summary-${matchId}-${cycle}-${innings}`,
    }
  );
}

export async function closeAIQueue() {
  if (queue) {
    await queue.close();
    queue = null;
  }

  if (connection) {
    connection.disconnect();
    connection = null;
  }
}
import { Worker } from "bullmq";
import Redis from "ioredis";

import { env } from "../config/env";

import {
  AI_QUEUE_NAME,
  type AIJob,
} from "./ai-job-queue";

import {
  enhanceBallCommentary,
} from "../ai/commentary.service";

import {
  generateInningsSummary,
} from "../ai/innings-summary.service";

import {
  dispatchMatchEvent,
} from "../redis/event-bus";

let worker: Worker<AIJob> | null = null;

let connection: Redis | null = null;

export async function startAIWorker() {
  if (
    !env.REDIS_ENABLED ||
    !env.AI_WORKER_ENABLED ||
    worker
  ) {
    return;
  }

  connection = new Redis(
    env.REDIS_URL,
    {
      maxRetriesPerRequest: null,
    }
  );

  connection.on("error", error => {
    console.error(
      "[AI Worker Redis]",
      error.message
    );
  });

  worker = new Worker<AIJob>(
    AI_QUEUE_NAME,

    async job => {
      const data = job.data;

      if (data.type === "commentary") {
        await enhanceBallCommentary(
          data.ballId,
          dispatchMatchEvent
        );

        return;
      }

      if (data.type === "summary") {
        await generateInningsSummary(
          data.matchId,
          data.cycle,
          data.innings,
          dispatchMatchEvent
        );

        return;
      }

      throw new Error(
        "Unknown AI job type"
      );
    },

    {
      connection,

      concurrency:
        env.AI_WORKER_CONCURRENCY,

      limiter: {
        max: 20,
        duration: 60000,
      },
    }
  );

  worker.on("completed", job => {
    console.log(
      `[AI Worker] Completed ${job.id}`
    );
  });

  worker.on("failed", (job, error) => {
    console.error(
      `[AI Worker] Failed ${job?.id}`,
      error.message
    );
  });

  worker.on("error", error => {
    console.error(
      "[AI Worker]",
      error.message
    );
  });

  await worker.waitUntilReady();

  console.log(
    `[AI Worker] Ready: ${env.INSTANCE_ID}`
  );
}

export async function stopAIWorker() {
  if (worker) {
    await worker.close();
    worker = null;
  }

  if (connection) {
    connection.disconnect();
    connection = null;
  }
}
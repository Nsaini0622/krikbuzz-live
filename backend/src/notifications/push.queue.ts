import {
  Queue,
  Worker,
} from "bullmq";

import Redis from "ioredis";

import {
  env,
} from "../config/env";

import {
  configurePush,
  sendWicketNotification,
} from "./push.service";

interface PushJob {
  ballId: string;
}

const QUEUE_NAME =
  "krikbuzz-wicket-notifications";

let queue: Queue<PushJob> | null = null;

let worker: Worker<PushJob> | null = null;

let producerConnection:
  Redis | null = null;

let workerConnection:
  Redis | null = null;

function getQueue() {
  if (!queue) {
    producerConnection = new Redis(
      env.REDIS_URL,
      {
        maxRetriesPerRequest: 2,
      }
    );

    producerConnection.on(
      "error",
      console.error
    );

    queue = new Queue<PushJob>(
      QUEUE_NAME,
      {
        connection: producerConnection,

        defaultJobOptions: {
          attempts: 3,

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
          },
        },
      }
    );
  }

  return queue;
}

export async function enqueueWicketNotification(
  ballId: string
) {
  if (!env.PUSH_ENABLED) {
    return;
  }

  if (!env.REDIS_ENABLED) {
    await sendWicketNotification(ballId);
    return;
  }

  await getQueue().add(
    "wicket",
    {
      ballId,
    },
    {
      jobId: `wicket-${ballId}`,
    }
  );
}

export async function startPushWorker() {
  if (!env.PUSH_ENABLED) {
    return;
  }

  configurePush();

  if (
    !env.REDIS_ENABLED ||
    worker
  ) {
    return;
  }

  workerConnection = new Redis(
    env.REDIS_URL,
    {
      maxRetriesPerRequest: null,
    }
  );

  workerConnection.on(
    "error",
    console.error
  );

  worker = new Worker<PushJob>(
    QUEUE_NAME,

    async job => {
      await sendWicketNotification(
        job.data.ballId
      );
    },

    {
      connection: workerConnection,
      concurrency: 2,
    }
  );

  worker.on(
    "error",
    console.error
  );

  worker.on(
    "failed",
    (job, error) => {
      console.error(
        "[Push Worker]",
        job?.id,
        error.message
      );
    }
  );

  await worker.waitUntilReady();

  console.log("[Push Worker] Ready");
}

export async function stopPushWorker() {
  if (worker) {
    await worker.close();
    worker = null;
  }

  if (queue) {
    await queue.close();
    queue = null;
  }

  producerConnection?.disconnect();
  workerConnection?.disconnect();

  producerConnection = null;
  workerConnection = null;
}
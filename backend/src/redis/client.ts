import Redis from "ioredis";
import { env } from "../config/env";

let client: Redis | null = null;

export function getRedis(): Redis {
  if (!client) {
    client = new Redis(env.REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 2,
      enableReadyCheck: true,

      retryStrategy(times) {
        return Math.min(times * 200, 3000);
      },
    });

    client.on("error", error => {
      console.error(
        "[Redis]",
        error.message
      );
    });
  }

  return client;
}

export async function connectRedis() {
  if (!env.REDIS_ENABLED) {
    return;
  }

  const redis = getRedis();

  if (redis.status === "wait") {
    await redis.connect();
  }

  await redis.ping();

  console.log("[Redis] Connected");
}

export async function disconnectRedis() {
  if (client) {
    client.disconnect();
    client = null;
  }
}
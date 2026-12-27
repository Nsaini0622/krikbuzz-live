import Redis from "ioredis";
import { randomUUID } from "node:crypto";

import { env } from "../config/env";
import { getRedis } from "./client";

import {
  broadcastToMatch,
} from "../websocket/hub";

interface EventEnvelope {
  id: string;
  origin: string;
  matchId: string;
  payload: unknown;
  timestamp: number;
}

let subscriber: Redis | null = null;

let subscriptionReady = false;

let onConnectionLost:
  | (() => void)
  | null = null;

const origin = `${env.INSTANCE_ID}:${randomUUID()}`;

export function isEventBusReady() {
  return !env.REDIS_ENABLED || subscriptionReady;
}

export async function initializeEventBus(
  disconnectSockets: () => void
) {
  if (!env.REDIS_ENABLED) {
    return;
  }

  onConnectionLost = disconnectSockets;

  subscriber = new Redis(env.REDIS_URL, {
    lazyConnect: true,
    maxRetriesPerRequest: null,
    autoResubscribe: false,
  });

  subscriber.on("error", error => {
    console.error(
      "[Redis Subscriber]",
      error.message
    );
  });

  subscriber.on("close", () => {
    subscriptionReady = false;
    onConnectionLost?.();
  });

  subscriber.on("ready", () => {
    void subscribe().catch(error => {
      console.error(
        "[Redis Subscribe]",
        error
      );

      subscriber?.disconnect(true);
    });
  });

  subscriber.on(
    "message",
    (channel, rawMessage) => {
      if (channel !== env.REDIS_CHANNEL) {
        return;
      }

      try {
        const event = JSON.parse(
          rawMessage
        ) as EventEnvelope;

        if (
          !event ||
          typeof event.matchId !== "string" ||
          !event.payload
        ) {
          return;
        }

        broadcastToMatch(
          event.matchId,
          event.payload
        );
      } catch (error) {
        console.error(
          "[Event Bus] Invalid event",
          error
        );
      }
    }
  );

  async function subscribe() {
    if (!subscriber) return;

    await subscriber.subscribe(
      env.REDIS_CHANNEL
    );

    subscriptionReady = true;
  }

  await subscriber.connect();

  await subscribe();

  console.log(
    `[Event Bus] Subscribed: ${env.REDIS_CHANNEL}`
  );
}

export async function publishMatchEvent(
  matchId: string,
  payload: unknown
): Promise<void> {
  if (!env.REDIS_ENABLED) {
    broadcastToMatch(matchId, payload);
    return;
  }

  const event: EventEnvelope = {
    id: randomUUID(),
    origin,
    matchId,
    payload,
    timestamp: Date.now(),
  };

  await getRedis().publish(
    env.REDIS_CHANNEL,
    JSON.stringify(event)
  );
}

export function dispatchMatchEvent(
  matchId: string,
  payload: unknown
): void {
  void publishMatchEvent(
    matchId,
    payload
  ).catch(error => {
    console.error(
      "[Event Bus] Publish failed",
      error
    );

    onConnectionLost?.();
  });
}

export async function closeEventBus() {
  subscriptionReady = false;

  if (subscriber) {
    subscriber.disconnect();
    subscriber = null;
  }

  onConnectionLost = null;
}
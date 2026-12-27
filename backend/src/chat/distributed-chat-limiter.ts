import { env } from "../config/env";

import {
  ApiError,
} from "../utils/api-error";

import {
  chatRateLimiter,
} from "./chat-rate-limiter";

import {
  consumeRateLimit,
} from "../redis/rate-limiter";

export async function consumeChatLimit(
  userId: string
): Promise<void> {
  if (!env.REDIS_ENABLED) {
    chatRateLimiter.consume(userId);
    return;
  }

  let result;

  try {
    result = await consumeRateLimit(
      `chat:${userId}`,
      5,
      10000
    );
  } catch {
    throw new ApiError(
      503,
      "Chat rate limiter temporarily unavailable"
    );
  }

  if (!result.allowed) {
    throw new ApiError(
      429,
      "Too many messages. Please wait before sending again."
    );
  }
}
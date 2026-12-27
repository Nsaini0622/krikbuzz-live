import { randomUUID } from "node:crypto";

import { getRedis } from "./client";

const SLIDING_WINDOW_SCRIPT = `
local key = KEYS[1]
local window = tonumber(ARGV[1])
local limit = tonumber(ARGV[2])
local member = ARGV[3]

local time = redis.call("TIME")
local now = tonumber(time[1]) * 1000
  + math.floor(tonumber(time[2]) / 1000)

redis.call(
  "ZREMRANGEBYSCORE",
  key,
  "-inf",
  now - window
)

local count = redis.call("ZCARD", key)

if count >= limit then
  local oldest = redis.call(
    "ZRANGE", key, 0, 0, "WITHSCORES"
  )

  local retry = window

  if oldest[2] then
    retry = math.max(
      1,
      tonumber(oldest[2]) + window - now
    )
  end

  return {0, 0, retry}
end

redis.call("ZADD", key, now, member)
redis.call("PEXPIRE", key, window)

return {1, limit - count - 1, 0}
`;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
}

export async function consumeRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const result = await getRedis().eval(
    SLIDING_WINDOW_SCRIPT,
    1,
    `krikbuzz:rate:${key}`,
    String(windowMs),
    String(limit),
    randomUUID()
  ) as [number, number, number];

  return {
    allowed: result[0] === 1,
    remaining: result[1],
    retryAfterMs: result[2],
  };
}
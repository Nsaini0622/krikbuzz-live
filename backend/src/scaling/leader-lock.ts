import { randomUUID } from "node:crypto";

import { env } from "../config/env";
import { getRedis } from "../redis/client";

const LOCK_KEY =
  "krikbuzz:simulator:leader:demo";

const owner =
  `${env.INSTANCE_ID}:${randomUUID()}`;

const RENEW_SCRIPT = `
if redis.call("GET", KEYS[1]) == ARGV[1] then
  return redis.call(
    "PEXPIRE",
    KEYS[1],
    ARGV[2]
  )
end

return 0
`;

const RELEASE_SCRIPT = `
if redis.call("GET", KEYS[1]) == ARGV[1] then
  return redis.call("DEL", KEYS[1])
end

return 0
`;

export async function acquireOrRenewLeadership():
  Promise<boolean> {
  if (!env.REDIS_ENABLED) {
    return true;
  }

  const redis = getRedis();

  const renewed = await redis.eval(
    RENEW_SCRIPT,
    1,
    LOCK_KEY,
    owner,
    String(env.SIMULATOR_LOCK_TTL_MS)
  );

  if (Number(renewed) === 1) {
    return true;
  }

  const acquired = await redis.set(
    LOCK_KEY,
    owner,
    "PX",
    env.SIMULATOR_LOCK_TTL_MS,
    "NX"
  );

  return acquired === "OK";
}

export async function releaseLeadership() {
  if (!env.REDIS_ENABLED) {
    return;
  }

  await getRedis().eval(
    RELEASE_SCRIPT,
    1,
    LOCK_KEY,
    owner
  );
}
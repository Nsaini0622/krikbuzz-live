import { Router } from "express";

import { prisma } from "../config/database";
import { env } from "../config/env";

import {
  getRedis,
} from "../redis/client";

import {
  isEventBusReady,
} from "../redis/event-bus";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    if (env.REDIS_ENABLED) {
      await getRedis().ping();

      if (!isEventBusReady()) {
        throw new Error(
          "Event bus unavailable"
        );
      }
    }

    res.status(200).json({
      status: "ready",
      instanceId: env.INSTANCE_ID,
      redis: env.REDIS_ENABLED,
    });
  } catch {
    res.status(503).json({
      status: "not_ready",
      instanceId: env.INSTANCE_ID,
    });
  }
});

export default router;
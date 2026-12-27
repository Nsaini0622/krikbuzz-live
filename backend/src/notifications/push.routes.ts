import { Router } from "express";

import {
  env,
} from "../config/env";

import {
  prisma,
} from "../config/database";

import {
  distributedRateLimit,
} from "../middleware/distributed-rate-limit";

import {
  pushSubscriptionSchema,
  unsubscribeSchema,
} from "./push.validator";

const router = Router();

const limiter = distributedRateLimit(
  "push-subscriptions",
  20,
  60000
);

router.get("/public-key", (_req, res) => {
  res.json({
    enabled: env.PUSH_ENABLED,

    publicKey: env.PUSH_ENABLED
      ? env.VAPID_PUBLIC_KEY
      : null,
  });
});

router.post(
  "/subscribe",
  limiter,

  async (req, res, next) => {
    try {
      if (!env.PUSH_ENABLED) {
        res.status(503).json({
          message:
            "Push notifications are disabled",
        });

        return;
      }

      const data =
        pushSubscriptionSchema.parse(
          req.body
        );

      const existing =
        await prisma.pushSubscription
          .findUnique({
            where: {
              endpoint: data.endpoint,
            },
          });

      if (
        existing &&
        existing.auth !== data.keys.auth
      ) {
        res.status(409).json({
          message:
            "Subscription conflict",
        });

        return;
      }

      await prisma.pushSubscription.upsert({
        where: {
          endpoint: data.endpoint,
        },

        create: {
          endpoint: data.endpoint,
          p256dh: data.keys.p256dh,
          auth: data.keys.auth,
          matchId: "demo",
        },

        update: {
          p256dh: data.keys.p256dh,
        },
      });

      res.status(201).json({
        subscribed: true,
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/unsubscribe",
  limiter,

  async (req, res, next) => {
    try {
      const data =
        unsubscribeSchema.parse(
          req.body
        );

      await prisma.pushSubscription
        .deleteMany({
          where: {
            endpoint: data.endpoint,
            auth: data.auth,
          },
        });

      res.json({
        subscribed: false,
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
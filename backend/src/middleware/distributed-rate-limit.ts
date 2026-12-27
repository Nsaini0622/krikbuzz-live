import type {
  RequestHandler,
} from "express";

import { rateLimit } from "express-rate-limit";

import { env } from "../config/env";

import {
  consumeRateLimit,
} from "../redis/rate-limiter";

export function distributedRateLimit(
  scope: string,
  limit: number,
  windowMs: number
): RequestHandler {
  const localLimiter = rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
  });

  return async (req, res, next) => {
    if (!env.REDIS_ENABLED) {
      localLimiter(req, res, next);
      return;
    }

    const identity =
      req.user?.id ||
      req.ip ||
      "unknown";

    try {
      const result = await consumeRateLimit(
        `${scope}:${identity}`,
        limit,
        windowMs
      );

      res.setHeader(
        "RateLimit-Limit",
        String(limit)
      );

      res.setHeader(
        "RateLimit-Remaining",
        String(result.remaining)
      );

      if (!result.allowed) {
        res.setHeader(
          "Retry-After",
          String(
            Math.ceil(
              result.retryAfterMs / 1000
            )
          )
        );

        res.status(429).json({
          message:
            "Too many requests. Try again later.",
        });

        return;
      }

      next();
    } catch {
      res.status(503).json({
        message:
          "Rate limiting service unavailable",
      });
    }
  };
}
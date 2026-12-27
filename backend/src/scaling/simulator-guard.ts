import { prisma } from "../config/database";
import { env } from "../config/env";

import {
  generateNextBall,
} from "../services/ball.service";

import {
  ApiError,
} from "../utils/api-error";

export async function generateCoordinatedBall(
  matchId: string,
  automatic: boolean
) {
  if (!env.REDIS_ENABLED) {
    return generateNextBall(matchId);
  }

  return prisma.$transaction(
    async tx => {
      const rows = await tx.$queryRaw<
        { acquired: boolean }[]
      >`
        SELECT pg_try_advisory_xact_lock(
          92731,
          1
        ) AS acquired
      `;

      if (!rows[0]?.acquired) {
        if (automatic) {
          return null;
        }

        throw new ApiError(
          409,
          "Simulator busy. Try again."
        );
      }

      if (automatic) {
        const latest = await tx.ball.findFirst({
          where: { matchId },
          orderBy: { seq: "desc" },
          select: { createdAt: true },
        });

        if (
          latest &&
          Date.now() -
            latest.createdAt.getTime() <
            env.BALL_INTERVAL_MS - 100
        ) {
          return null;
        }
      }

      return generateNextBall(matchId);
    },
    {
      maxWait: 5000,
      timeout: 30000,
    }
  );
}
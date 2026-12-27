import {
  PredictionStatus,
  Prisma,
} from "@prisma/client";

import { prisma } from "../config/database";
import { ApiError } from "../utils/api-error";

export async function getLeaderboard(
  matchId: string
) {
  return prisma.$transaction(
    async (tx) => {
      const match = await tx.match.findUnique({
        where: { id: matchId },
        select: {
          id: true,
          lastSeq: true,
          currentCycle: true,
        },
      });

      if (!match) {
        throw new ApiError(
          404,
          "Match not found"
        );
      }

      const totals = await tx.prediction.groupBy({
        by: ["userId"],

        where: {
          matchId,
          status: PredictionStatus.SCORED,
        },

        _sum: {
          points: true,
        },

        _count: {
          id: true,
        },
      });

      const exactMatches =
        await tx.prediction.groupBy({
          by: ["userId"],

          where: {
            matchId,
            status: PredictionStatus.SCORED,
            points: 10,
          },

          _count: {
            id: true,
          },
        });

      const exactMap = new Map(
        exactMatches.map((item) => [
          item.userId,
          item._count.id,
        ])
      );

      const users = await tx.user.findMany({
        where: {
          id: {
            in: totals.map((item) => item.userId),
          },
        },

        select: {
          id: true,
          name: true,
        },
      });

      const userMap = new Map(
        users.map((user) => [
          user.id,
          user.name,
        ])
      );

      const entries = totals
        .map((item) => ({
          userId: item.userId,

          name:
            userMap.get(item.userId) ??
            "Unknown fan",

          points: item._sum.points ?? 0,

          predictions: item._count.id,

          exactMatches:
            exactMap.get(item.userId) ?? 0,
        }))
        .sort((a, b) =>
          b.points - a.points ||
          b.exactMatches - a.exactMatches ||
          a.userId.localeCompare(b.userId)
        );

      const leaderboard = entries
        .slice(0, 100)
        .map((entry, index) => ({
          rank: index + 1,
          ...entry,

          accuracy:
            entry.predictions > 0
              ? Number(
                  (
                    entry.exactMatches /
                    entry.predictions *
                    100
                  ).toFixed(1)
                )
              : 0,
        }));

      return {
        matchId,
        lastSeq: match.lastSeq,
        currentCycle: match.currentCycle,
        totalFans: entries.length,
        leaderboard,
      };
    },
    {
      isolationLevel:
        Prisma.TransactionIsolationLevel.RepeatableRead,
    }
  );
}
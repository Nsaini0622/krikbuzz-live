import {
  Prisma,
  PredictionStatus,
  Role,
  type Prediction,
} from "@prisma/client";

import { prisma } from "../config/database";
import { ApiError } from "../utils/api-error";

import {
  toDatabaseBucket,
  toPublicBucket,
} from "../predictions/prediction.rules";

import {
  getPredictionWindow,
} from "../predictions/prediction.window";

import type {
  PredictionInput,
} from "../validators/prediction.validator";

function serializePrediction(
  prediction: Prediction
) {
  return {
    id: prediction.id,
    matchId: prediction.matchId,
    cycle: prediction.cycle,
    innings: prediction.innings,
    over: prediction.over,
    bucket: toPublicBucket(prediction.bucket),
    status: prediction.status,
    points: prediction.points,
    actualRuns: prediction.actualRuns,
    createdAt: prediction.createdAt.toISOString(),
    scoredAt:
      prediction.scoredAt?.toISOString() ?? null,
  };
}

function delay(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

export async function submitPrediction(
  userId: string,
  matchId: string,
  input: PredictionInput
) {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await prisma.$transaction(
        async (tx) => {
          const user = await tx.user.findUnique({
            where: { id: userId },
            select: {
              id: true,
              role: true,
            },
          });

          if (!user) {
            throw new ApiError(
              401,
              "Authentication required"
            );
          }

          if (user.role !== Role.FAN) {
            throw new ApiError(
              403,
              "Only fans can submit predictions"
            );
          }

          const window = await getPredictionWindow(
            tx,
            matchId
          );

          if (
            input.cycle !== undefined &&
            input.cycle !== window.cycle
          ) {
            throw new ApiError(
              409,
              "Match cycle changed. Refresh prediction."
            );
          }

          const identity = {
            userId,
            matchId,
            cycle: window.cycle,
            innings: input.innings,
            over: input.over,
          };

          const existing =
            await tx.prediction.findUnique({
              where: {
                userId_matchId_cycle_innings_over:
                  identity,
              },
            });

          if (existing) {
            throw new ApiError(
              409,
              "You already predicted this over"
            );
          }

          if (
            !window.open ||
            input.innings !== window.innings ||
            input.over !== window.over
          ) {
            throw new ApiError(
              409,
              "Prediction window is closed or has changed"
            );
          }

          // Force a write conflict with concurrent
          // simulator transactions on this match.
          await tx.match.update({
            where: { id: matchId },
            data: {
              updatedAt: new Date(),
            },
          });

          const prediction =
            await tx.prediction.create({
              data: {
                ...identity,
                bucket: toDatabaseBucket(input.bucket),
                status: PredictionStatus.PENDING,
                points: 0,
              },
            });

          return serializePrediction(prediction);
        },
        {
          isolationLevel:
            Prisma.TransactionIsolationLevel.Serializable,
          maxWait: 5000,
          timeout: 10000,
        }
      );
    } catch (error) {
      if (
        error instanceof
        Prisma.PrismaClientKnownRequestError
      ) {
        if (error.code === "P2002") {
          throw new ApiError(
            409,
            "You already predicted this over"
          );
        }

        if (error.code === "P2034") {
          if (attempt < 4) {
            await delay(25 * (attempt + 1));
            continue;
          }

          throw new ApiError(
            503,
            "Match is busy. Please try again."
          );
        }
      }

      throw error;
    }
  }

  throw new ApiError(
    503,
    "Unable to submit prediction"
  );
}

export async function fetchPredictionWindow(
  matchId: string
) {
  return prisma.$transaction(
    (tx) => getPredictionWindow(tx, matchId),
    {
      isolationLevel:
        Prisma.TransactionIsolationLevel.RepeatableRead,
    }
  );
}

export async function getPredictionHistory(
  userId: string,
  matchId: string
) {
  const predictions =
    await prisma.prediction.findMany({
      where: {
        userId,
        matchId,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 100,
    });

  return predictions.map(serializePrediction);
}
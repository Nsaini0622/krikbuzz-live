import {
  PredictionStatus,
  type Prisma,
} from "@prisma/client";

import {
  calculatePredictionPoints,
} from "./prediction.rules";

interface OverIdentity {
  matchId: string;
  cycle: number;
  innings: number;
  over: number;
}

export async function lockOverPredictions(
  tx: Prisma.TransactionClient,
  identity: OverIdentity
) {
  return tx.prediction.updateMany({
    where: {
      ...identity,
      status: PredictionStatus.PENDING,
    },
    data: {
      status: PredictionStatus.LOCKED,
    },
  });
}

export async function settleOverPredictions(
  tx: Prisma.TransactionClient,
  identity: OverIdentity
) {
  const legalBalls = await tx.ball.count({
    where: {
      ...identity,
      isLegal: true,
    },
  });

  if (legalBalls !== 6) {
    return {
      settled: 0,
      actualRuns: null,
    };
  }

  const aggregate = await tx.ball.aggregate({
    where: identity,
    _sum: {
      totalRuns: true,
    },
  });

  const actualRuns =
    aggregate._sum.totalRuns ?? 0;

  const predictions = await tx.prediction.findMany({
    where: {
      ...identity,
      status: PredictionStatus.LOCKED,
    },
  });

  let settled = 0;

  for (const prediction of predictions) {
    const points = calculatePredictionPoints(
      prediction.bucket,
      actualRuns
    );

    const result = await tx.prediction.updateMany({
      where: {
        id: prediction.id,
        status: PredictionStatus.LOCKED,
      },
      data: {
        status: PredictionStatus.SCORED,
        actualRuns,
        points,
        scoredAt: new Date(),
      },
    });

    settled += result.count;
  }

  return {
    settled,
    actualRuns,
  };
}

export async function cancelInningsPredictions(
  tx: Prisma.TransactionClient,
  identity: {
    matchId: string;
    cycle: number;
    innings: number;
  }
) {
  return tx.prediction.updateMany({
    where: {
      ...identity,
      status: {
        in: [
          PredictionStatus.PENDING,
          PredictionStatus.LOCKED,
        ],
      },
    },
    data: {
      status: PredictionStatus.CANCELLED,
      points: 0,
    },
  });
}
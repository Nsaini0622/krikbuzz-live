import {
  Prisma,
  MatchStatus,
  ExtraType,
} from "@prisma/client";

import {
  createFallbackCommentary,
} from "../ai/commentary.rules";

import { prisma } from "../config/database";
import { ApiError } from "../utils/api-error";

import {
  generateDelivery,
} from "../simulator/delivery-generator";

import {
  applyDelivery,
} from "../simulator/scoring-engine";

import {
  formatOvers,
  calculateRunRate,
  calculateRequiredRunRate,
  getBowlerIndex,
  getMatchResult,
} from "../simulator/rules";

import {
  lockOverPredictions,
  settleOverPredictions,
  cancelInningsPredictions,
} from "../predictions/prediction.settlement";

const ballInclude = {
  batter: true,
  bowler: true,
  dismissedPlayer: true,
} satisfies Prisma.BallInclude;

type BallWithPlayers = Prisma.BallGetPayload<{
  include: typeof ballInclude;
}>;

export function serializeBall(ball: BallWithPlayers) {
  return {
    type: "ball" as const,

    id: ball.id,
    matchId: ball.matchId,
    seq: ball.seq,
    cycle: ball.cycle,
    innings: ball.innings,

    over: ball.over,
    ballInOver: ball.ballInOver,

    batter: ball.batter.name,
    bowler: ball.bowler.name,
    battingTeam: ball.batter.team,
    bowlingTeam: ball.bowler.team,

    batterRuns: ball.batterRuns,
    extraRuns: ball.extraRuns,
    totalRuns: ball.totalRuns,
    extraType: ball.extraType,

    isLegal: ball.isLegal,
    isWicket: ball.isWicket,
    wicketType: ball.wicketType,

    dismissedPlayer:
      ball.dismissedPlayer?.name ?? null,

    scoreAfter: ball.scoreAfter,
    wicketsAfter: ball.wicketsAfter,
    legalBallsAfter: ball.legalBallsAfter,

    overs: formatOvers(ball.legalBallsAfter),

    runRate: calculateRunRate(
      ball.scoreAfter,
      ball.legalBallsAfter
    ),

    freeHitBefore: ball.freeHitBefore,
    freeHitAfter: ball.freeHitAfter,

    commentary: ball.commentary,
    commentarySource: ball.commentarySource,

    createdAt: ball.createdAt.toISOString(),
  };
}

function buildCommentary(
  batter: string,
  bowler: string,
  delivery: ReturnType<typeof generateDelivery>
): string {
  const prefix = `${bowler} to ${batter}.`;

  if (delivery.isWicket) {
    return `${prefix} WICKET! ${delivery.wicketType}.`;
  }

  if (delivery.extraType !== ExtraType.NONE) {
    return `${prefix} ${delivery.extraType}, ${delivery.extraRuns} extra run(s).`;
  }

  switch (delivery.batterRuns) {
    case 0:
      return `${prefix} Dot ball.`;
    case 4:
      return `${prefix} FOUR!`;
    case 6:
      return `${prefix} SIX!`;
    default:
      return `${prefix} ${delivery.batterRuns} run(s).`;
  }
}

export async function getMatchSnapshot(
  matchId: string
) {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: {
      inningsData: {
        orderBy: [
          { cycle: "desc" },
          { number: "asc" },
        ],
        take: 4,
      },
    },
  });

  if (!match) {
    throw new ApiError(404, "Match not found");
  }

  const current = match.inningsData.find(
    (item) =>
      item.cycle === match.currentCycle &&
      item.number === match.innings
  );

  return {
    ...match,

    battingTeam: current?.battingTeam ?? match.teamA,
    bowlingTeam: current?.bowlingTeam ?? match.teamB,

    overs: formatOvers(match.legalBalls),

    runRate: calculateRunRate(
      match.runs,
      match.legalBalls
    ),

    target: current?.target ?? null,

    requiredRunRate: calculateRequiredRunRate(
      match.runs,
      current?.target ?? null,
      match.legalBalls
    ),

    inningsCompleted: current?.completed ?? false,

    freeHit: current?.freeHit ?? false,
  };
}

export async function getBallsSince(
  matchId: string,
  since: number
) {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    select: { id: true },
  });

  if (!match) {
    throw new ApiError(404, "Match not found");
  }

  const balls = await prisma.ball.findMany({
    where: {
      matchId,
      seq: { gt: since },
    },

    include: ballInclude,

    orderBy: {
      seq: "asc",
    },
  });

  return balls.map(serializeBall);
}

export async function getRecentBalls(
  matchId: string
) {
  const balls = await prisma.ball.findMany({
    where: { matchId },

    include: ballInclude,

    orderBy: {
      seq: "desc",
    },

    take: 30,
  });

  return balls.map(serializeBall);
}

export async function generateNextBall(
  matchId = "demo",
  random: () => number = Math.random
) {
  // Retry serialization conflicts.
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await prisma.$transaction(
        async (tx) => {
          const match = await tx.match.findUnique({
            where: { id: matchId },
          });

          if (!match) {
            throw new ApiError(404, "Match not found");
          }

          let cycle = match.currentCycle;
          let inningsNumber = match.innings;

          let innings = await tx.innings.findUnique({
            where: {
              matchId_cycle_number: {
                matchId,
                cycle,
                number: inningsNumber,
              },
            },
          });

          if (!innings) {
            throw new Error("Innings state missing");
          }

          // Transition before generating the next delivery.
          if (innings.completed) {
            let target: number | null = null;

            if (inningsNumber === 1) {
              target = innings.runs + 1;
              inningsNumber = 2;
            } else {
              cycle += 1;
              inningsNumber = 1;
            }

            innings = await tx.innings.create({
              data: {
                matchId,
                cycle,
                number: inningsNumber,

                battingTeam:
                  inningsNumber === 1
                    ? match.teamA
                    : match.teamB,

                bowlingTeam:
                  inningsNumber === 1
                    ? match.teamB
                    : match.teamA,

                target,
              },
            });
          }

          const battingPlayers =
            await tx.player.findMany({
              where: {
                matchId,
                team: innings.battingTeam,
              },
              orderBy: {
                battingOrder: "asc",
              },
            });

          const bowlingPlayers =
            await tx.player.findMany({
              where: {
                matchId,
                team: innings.bowlingTeam,
              },
              orderBy: {
                battingOrder: "asc",
              },
            });

          if (
            battingPlayers.length !== 11 ||
            bowlingPlayers.length !== 11
          ) {
            throw new Error("Playing XI is incomplete");
          }

          const batter =
            battingPlayers[innings.strikerIndex];

          const bowler =
            bowlingPlayers[
              getBowlerIndex(innings.legalBalls)
            ];

          if (!batter || !bowler) {
            throw new Error("Invalid player state");
          }

          const delivery = generateDelivery(
            innings.freeHit,
            random
          );

          const result = applyDelivery(
            {
              runs: innings.runs,
              wickets: innings.wickets,
              legalBalls: innings.legalBalls,

              strikerIndex: innings.strikerIndex,
              nonStrikerIndex: innings.nonStrikerIndex,
              nextBatterIndex: innings.nextBatterIndex,

              freeHit: innings.freeHit,
              target: innings.target,
            },
            delivery
          );

          const next = result.state;

          // Sequence never resets between innings or cycles.
          const seq = match.lastSeq + 1;

          const predictionIdentity = {
  matchId,
  cycle: innings.cycle,
  innings: innings.number,
  over: Math.floor(innings.legalBalls / 6) + 1,
};

await lockOverPredictions(
  tx,
  predictionIdentity
);

          const ball = await tx.ball.create({
            data: {
              matchId,
              seq,
              cycle,
              innings: inningsNumber,

              over:
                Math.floor(innings.legalBalls / 6) + 1,

              ballInOver:
                (innings.legalBalls % 6) + 1,

              batterId: batter.id,
              bowlerId: bowler.id,

              batterRuns: delivery.batterRuns,
              extraRuns: delivery.extraRuns,
              totalRuns: result.totalRuns,
              extraType: delivery.extraType,

              isLegal: delivery.isLegal,
              isWicket: delivery.isWicket,
              wicketType: delivery.wicketType,

              dismissedPlayerId:
                delivery.isWicket
                  ? batter.id
                  : null,

              scoreAfter: next.runs,
              wicketsAfter: next.wickets,
              legalBallsAfter: next.legalBalls,

              freeHitBefore: innings.freeHit,
              freeHitAfter: next.freeHit,

              commentary: createFallbackCommentary({
  batter: batter.name,
  bowler: bowler.name,
  batterRuns: delivery.batterRuns,
  extraRuns: delivery.extraRuns,
  totalRuns: result.totalRuns,
  extraType: delivery.extraType,
  isWicket: delivery.isWicket,
  wicketType: delivery.wicketType,
  scoreAfter: result.state.runs,
  wicketsAfter: result.state.wickets,
}),

commentarySource: "template",
            },

            include: ballInclude,
          });

          // Settle predictions when the over is completed.
if (
  ball.isLegal &&
  ball.legalBallsAfter % 6 === 0
) {
  await settleOverPredictions(
    tx,
    predictionIdentity
  );
}

// Cancel unresolved predictions when innings ends.
if (result.inningsCompleted) {
  await cancelInningsPredictions(tx, {
    matchId,
    cycle: predictionIdentity.cycle,
    innings: predictionIdentity.innings,
  });
}

          await tx.innings.update({
            where: {
              id: innings.id,
            },

            data: {
              ...next,

              completed: result.inningsCompleted,

              endedAt: result.inningsCompleted
                ? new Date()
                : null,
            },
          });

          let lastResult = match.lastResult;

          if (
            inningsNumber === 2 &&
            result.inningsCompleted
          ) {
            const first = await tx.innings.findUnique({
              where: {
                matchId_cycle_number: {
                  matchId,
                  cycle,
                  number: 1,
                },
              },
            });

            if (!first) {
              throw new Error("First innings missing");
            }

            lastResult = getMatchResult(
              match.teamA,
              match.teamB,
              first.runs,
              next.runs,
              next.wickets
            );
          }

          const updatedMatch = await tx.match.update({
            where: {
              id: matchId,
            },

            data: {
              currentCycle: cycle,
              innings: inningsNumber,
              lastSeq: seq,

              runs: next.runs,
              wickets: next.wickets,
              legalBalls: next.legalBalls,

              lastResult,

              // Demo is continuously available.
              status: MatchStatus.LIVE,
            },
          });

          return {
            ...serializeBall(ball),

            match: {
              ...updatedMatch,

              battingTeam: innings.battingTeam,
              bowlingTeam: innings.bowlingTeam,

              overs: formatOvers(next.legalBalls),

              runRate: calculateRunRate(
                next.runs,
                next.legalBalls
              ),

              target: innings.target,

              requiredRunRate:
                calculateRequiredRunRate(
                  next.runs,
                  innings.target,
                  next.legalBalls
                ),

              freeHit: next.freeHit,
              inningsCompleted:
                result.inningsCompleted,
            },
          };
        },

        {
          isolationLevel:
            Prisma.TransactionIsolationLevel.Serializable,

          maxWait: 5000,
          timeout: 10000,
        }
      );
    } catch (error) {
      const retryable =
        error instanceof
          Prisma.PrismaClientKnownRequestError &&
        (
          error.code === "P2034" ||
          error.code === "P2002"
        );

      if (!retryable || attempt === 4) {
        throw error;
      }

      await new Promise((resolve) =>
        setTimeout(resolve, 25 * (attempt + 1))
      );
    }
  }

  throw new Error("Unable to generate delivery");
}
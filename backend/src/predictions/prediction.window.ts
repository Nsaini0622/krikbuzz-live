import type { Prisma } from "@prisma/client";
import { ApiError } from "../utils/api-error";

export async function getPredictionWindow(
  tx: Prisma.TransactionClient,
  matchId: string
) {
  const match = await tx.match.findUnique({
    where: { id: matchId },
  });

  if (!match) {
    throw new ApiError(404, "Match not found");
  }

  const innings = await tx.innings.findUnique({
    where: {
      matchId_cycle_number: {
        matchId,
        cycle: match.currentCycle,
        number: match.innings,
      },
    },
  });

  const base = {
    matchId,
    cycle: match.currentCycle,
    innings: match.innings,
    lastSeq: match.lastSeq,
  };

  if (
    !innings ||
    innings.completed ||
    match.status !== "LIVE"
  ) {
    return {
      ...base,
      open: false,
      over: null,
      reason: "Waiting for the next innings",
    };
  }

  const currentOver =
    Math.floor(innings.legalBalls / 6) + 1;

  const firstDelivery = await tx.ball.findFirst({
    where: {
      matchId,
      cycle: match.currentCycle,
      innings: match.innings,
      over: currentOver,
    },
    select: { id: true },
  });

  const eligibleOver = firstDelivery
    ? currentOver + 1
    : currentOver;

  if (eligibleOver > 20) {
    return {
      ...base,
      open: false,
      over: null,
      reason: "No upcoming over available",
    };
  }

  return {
    ...base,
    open: true,
    over: eligibleOver,
    reason: null,
  };
}
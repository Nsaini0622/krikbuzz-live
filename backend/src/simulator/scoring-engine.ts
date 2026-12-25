import { ExtraType } from "@prisma/client";
import type { Delivery } from "./delivery-generator";
import {
  isInningsComplete,
  BALLS_PER_OVER,
} from "./rules";

export interface ScoringState {
  runs: number;
  wickets: number;
  legalBalls: number;
  strikerIndex: number;
  nonStrikerIndex: number;
  nextBatterIndex: number;
  freeHit: boolean;
  target: number | null;
}

export function applyDelivery(
  state: ScoringState,
  delivery: Delivery
) {
  if (isInningsComplete(state)) {
    throw new Error("Innings already completed");
  }

  if (
    delivery.isWicket &&
    (!delivery.isLegal || state.freeHit)
  ) {
    throw new Error("Invalid simulated dismissal");
  }

  const next: ScoringState = { ...state };

  const totalRuns =
    delivery.batterRuns + delivery.extraRuns;

  next.runs += totalRuns;

  if (delivery.isLegal) {
    next.legalBalls += 1;
  }

  if (delivery.isWicket) {
    next.wickets += 1;

    if (next.wickets < 10) {
      next.strikerIndex = next.nextBatterIndex;
      next.nextBatterIndex += 1;
    }
  }

  // Odd completed runs change strike.
  // Automatic wide/no-ball penalties do not.
  if (delivery.completedRuns % 2 !== 0) {
    [
      next.strikerIndex,
      next.nonStrikerIndex,
    ] = [
      next.nonStrikerIndex,
      next.strikerIndex,
    ];
  }

  const overCompleted =
    delivery.isLegal &&
    next.legalBalls % BALLS_PER_OVER === 0;

  const inningsCompleted = isInningsComplete(next);

  // End-of-over strike rotation.
  if (overCompleted && !inningsCompleted) {
    [
      next.strikerIndex,
      next.nonStrikerIndex,
    ] = [
      next.nonStrikerIndex,
      next.strikerIndex,
    ];
  }

  // Free hit survives subsequent illegal deliveries.
  if (delivery.extraType === ExtraType.NO_BALL) {
    next.freeHit = true;
  } else if (delivery.isLegal) {
    next.freeHit = false;
  }

  return {
    state: next,
    totalRuns,
    overCompleted,
    inningsCompleted,
  };
}
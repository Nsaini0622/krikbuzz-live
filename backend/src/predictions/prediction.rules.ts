import { PredictionBucket } from "@prisma/client";

export type PublicBucket = "0-5" | "6-10" | "11+";

const orderedBuckets: PredictionBucket[] = [
  PredictionBucket.RUNS_0_5,
  PredictionBucket.RUNS_6_10,
  PredictionBucket.RUNS_11_PLUS,
];

export function toDatabaseBucket(
  bucket: PublicBucket
): PredictionBucket {
  switch (bucket) {
    case "0-5":
      return PredictionBucket.RUNS_0_5;
    case "6-10":
      return PredictionBucket.RUNS_6_10;
    case "11+":
      return PredictionBucket.RUNS_11_PLUS;
  }
}

export function toPublicBucket(
  bucket: PredictionBucket
): PublicBucket {
  switch (bucket) {
    case PredictionBucket.RUNS_0_5:
      return "0-5";
    case PredictionBucket.RUNS_6_10:
      return "6-10";
    case PredictionBucket.RUNS_11_PLUS:
      return "11+";
  }
}

export function getActualBucket(
  runs: number
): PredictionBucket {
  if (!Number.isSafeInteger(runs) || runs < 0) {
    throw new Error("Invalid over runs");
  }

  if (runs <= 5) {
    return PredictionBucket.RUNS_0_5;
  }

  if (runs <= 10) {
    return PredictionBucket.RUNS_6_10;
  }

  return PredictionBucket.RUNS_11_PLUS;
}

export function calculatePredictionPoints(
  predicted: PredictionBucket,
  actualRuns: number
): number {
  const actual = getActualBucket(actualRuns);

  const distance = Math.abs(
    orderedBuckets.indexOf(predicted) -
    orderedBuckets.indexOf(actual)
  );

  if (distance === 0) return 10;
  if (distance === 1) return 3;

  return 0;
}
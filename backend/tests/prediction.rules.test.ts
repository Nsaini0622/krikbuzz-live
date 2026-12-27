import {
  describe,
  it,
  expect,
} from "vitest";

import {
  PredictionBucket,
} from "@prisma/client";

import {
  getActualBucket,
  calculatePredictionPoints,
  toDatabaseBucket,
  toPublicBucket,
} from "../src/predictions/prediction.rules";

const LOW = PredictionBucket.RUNS_0_5;
const MID = PredictionBucket.RUNS_6_10;
const HIGH = PredictionBucket.RUNS_11_PLUS;

describe("Prediction buckets", () => {
  it.each([
    [0, LOW],
    [5, LOW],
    [6, MID],
    [10, MID],
    [11, HIGH],
    [36, HIGH],
    [42, HIGH],
  ])(
    "maps %s runs to %s",
    (runs, expected) => {
      expect(
        getActualBucket(runs)
      ).toBe(expected);
    }
  );

  it("rejects negative runs", () => {
    expect(() =>
      getActualBucket(-1)
    ).toThrow();
  });

  it("rejects decimal runs", () => {
    expect(() =>
      getActualBucket(4.5)
    ).toThrow();
  });

  it("converts public bucket", () => {
    expect(
      toDatabaseBucket("6-10")
    ).toBe(MID);
  });

  it("serializes database bucket", () => {
    expect(
      toPublicBucket(HIGH)
    ).toBe("11+");
  });
});

describe("Prediction scoring", () => {
  it.each([
    [LOW, 4, 10],
    [LOW, 8, 3],
    [LOW, 14, 0],

    [MID, 4, 3],
    [MID, 8, 10],
    [MID, 14, 3],

    [HIGH, 4, 0],
    [HIGH, 8, 3],
    [HIGH, 14, 10],
  ])(
    "%s prediction, %s actual runs = %s points",
    (bucket, runs, expected) => {
      expect(
        calculatePredictionPoints(
          bucket,
          runs
        )
      ).toBe(expected);
    }
  );
});
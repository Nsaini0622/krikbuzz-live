import {
  describe,
  it,
  expect,
} from "vitest";

import { ExtraType } from "@prisma/client";

import {
  applyDelivery,
} from "../src/simulator/scoring-engine";

import type {
  ScoringState,
} from "../src/simulator/scoring-engine";

import {
  generateDelivery,
} from "../src/simulator/delivery-generator";

import type {
  Delivery,
} from "../src/simulator/delivery-generator";

import {
  formatOvers,
  calculateRunRate,
  calculateRequiredRunRate,
  getBowlerIndex,
  getMatchResult,
} from "../src/simulator/rules";

function initialState(
  changes: Partial<ScoringState> = {}
): ScoringState {
  return {
    runs: 0,
    wickets: 0,
    legalBalls: 0,

    strikerIndex: 0,
    nonStrikerIndex: 1,
    nextBatterIndex: 2,

    freeHit: false,
    target: null,

    ...changes,
  };
}

function delivery(
  changes: Partial<Delivery> = {}
): Delivery {
  return {
    batterRuns: 0,
    extraRuns: 0,
    completedRuns: 0,

    extraType: ExtraType.NONE,

    isLegal: true,
    isWicket: false,
    wicketType: null,

    ...changes,
  };
}

describe("Cricket scoring engine", () => {
  it("counts a legal dot ball", () => {
    const result = applyDelivery(
      initialState(),
      delivery()
    );

    expect(result.state.runs).toBe(0);
    expect(result.state.legalBalls).toBe(1);
  });

  it("rotates strike after a single", () => {
    const result = applyDelivery(
      initialState(),
      delivery({
        batterRuns: 1,
        completedRuns: 1,
      })
    );

    expect(result.state.runs).toBe(1);
    expect(result.state.strikerIndex).toBe(1);
    expect(result.state.nonStrikerIndex).toBe(0);
  });

  it("adds four runs without rotating strike", () => {
    const result = applyDelivery(
      initialState(),
      delivery({
        batterRuns: 4,
        completedRuns: 4,
      })
    );

    expect(result.state.runs).toBe(4);
    expect(result.state.strikerIndex).toBe(0);
  });

  it("adds six runs", () => {
    const result = applyDelivery(
      initialState(),
      delivery({
        batterRuns: 6,
        completedRuns: 6,
      })
    );

    expect(result.state.runs).toBe(6);
  });

  it("does not count a wide as a legal ball", () => {
    const result = applyDelivery(
      initialState(),
      delivery({
        extraType: ExtraType.WIDE,
        extraRuns: 1,
        isLegal: false,
      })
    );

    expect(result.state.runs).toBe(1);
    expect(result.state.legalBalls).toBe(0);
    expect(result.state.strikerIndex).toBe(0);
  });

  it("creates a free hit after a no-ball", () => {
    const result = applyDelivery(
      initialState(),
      delivery({
        extraType: ExtraType.NO_BALL,
        extraRuns: 1,
        isLegal: false,
      })
    );

    expect(result.state.freeHit).toBe(true);
    expect(result.state.legalBalls).toBe(0);
  });

  it("preserves free hit after a wide", () => {
    const result = applyDelivery(
      initialState({ freeHit: true }),
      delivery({
        extraType: ExtraType.WIDE,
        extraRuns: 1,
        isLegal: false,
      })
    );

    expect(result.state.freeHit).toBe(true);
  });

  it("consumes free hit after a legal ball", () => {
    const result = applyDelivery(
      initialState({ freeHit: true }),
      delivery()
    );

    expect(result.state.freeHit).toBe(false);
  });

  it("prevents simulated wicket on free hit", () => {
    const ball = generateDelivery(
      true,
      () => 0.09
    );

    expect(ball.isWicket).toBe(false);
  });

  it("rejects an invalid free-hit dismissal", () => {
    expect(() =>
      applyDelivery(
        initialState({ freeHit: true }),
        delivery({ isWicket: true })
      )
    ).toThrow("Invalid simulated dismissal");
  });

  it("counts a bye as a legal delivery", () => {
    const result = applyDelivery(
      initialState(),
      delivery({
        extraType: ExtraType.BYE,
        extraRuns: 1,
        completedRuns: 1,
      })
    );

    expect(result.state.runs).toBe(1);
    expect(result.state.legalBalls).toBe(1);
    expect(result.state.strikerIndex).toBe(1);
  });

  it("counts leg bye as extras", () => {
    const result = applyDelivery(
      initialState(),
      delivery({
        extraType: ExtraType.LEG_BYE,
        extraRuns: 1,
        completedRuns: 1,
      })
    );

    expect(result.state.runs).toBe(1);
    expect(result.state.legalBalls).toBe(1);
  });

  it("rotates strike after six legal balls", () => {
    const result = applyDelivery(
      initialState({ legalBalls: 5 }),
      delivery()
    );

    expect(result.overCompleted).toBe(true);
    expect(result.state.strikerIndex).toBe(1);
  });

  it("rotates twice for a single on ball six", () => {
    const result = applyDelivery(
      initialState({ legalBalls: 5 }),
      delivery({
        batterRuns: 1,
        completedRuns: 1,
      })
    );

    expect(result.state.strikerIndex).toBe(0);
  });

  it("introduces the next batter after wicket", () => {
    const result = applyDelivery(
      initialState(),
      delivery({
        isWicket: true,
        wicketType: "Bowled",
      })
    );

    expect(result.state.wickets).toBe(1);
    expect(result.state.strikerIndex).toBe(2);
    expect(result.state.nextBatterIndex).toBe(3);
  });

  it("completes innings after ten wickets", () => {
    const result = applyDelivery(
      initialState({
        wickets: 9,
        nextBatterIndex: 11,
      }),
      delivery({
        isWicket: true,
      })
    );

    expect(result.state.wickets).toBe(10);
    expect(result.inningsCompleted).toBe(true);
  });

  it("completes innings after 120 legal balls", () => {
    const result = applyDelivery(
      initialState({
        legalBalls: 119,
      }),
      delivery()
    );

    expect(result.state.legalBalls).toBe(120);
    expect(result.inningsCompleted).toBe(true);
  });

  it("completes innings when target is reached", () => {
    const result = applyDelivery(
      initialState({
        runs: 99,
        target: 100,
      }),
      delivery({
        batterRuns: 1,
        completedRuns: 1,
      })
    );

    expect(result.inningsCompleted).toBe(true);
  });

  it("rejects deliveries after innings completion", () => {
    expect(() =>
      applyDelivery(
        initialState({ legalBalls: 120 }),
        delivery()
      )
    ).toThrow("Innings already completed");
  });
});

describe("Cricket utilities", () => {
  it("formats overs correctly", () => {
    expect(formatOvers(27)).toBe("4.3");
    expect(formatOvers(120)).toBe("20.0");
  });

  it("calculates run rate correctly", () => {
    expect(calculateRunRate(42, 27)).toBe(9.33);
    expect(calculateRunRate(0, 0)).toBe(0);
  });

  it("calculates required run rate", () => {
    expect(
      calculateRequiredRunRate(100, 151, 90)
    ).toBe(10.2);
  });

  it("limits each bowler to four overs", () => {
    const counts = new Map<number, number>();

    for (let over = 0; over < 20; over++) {
      const bowler = getBowlerIndex(over * 6);

      counts.set(
        bowler,
        (counts.get(bowler) ?? 0) + 1
      );
    }

    expect(counts.size).toBe(5);

    for (const count of counts.values()) {
      expect(count).toBe(4);
    }
  });

  it("calculates match results", () => {
    expect(
      getMatchResult("India", "Australia", 150, 140, 8)
    ).toBe("India won by 10 runs");

    expect(
      getMatchResult("India", "Australia", 150, 151, 4)
    ).toBe("Australia won by 6 wickets");

    expect(
      getMatchResult("India", "Australia", 150, 150, 10)
    ).toBe("Match tied");
  });
});
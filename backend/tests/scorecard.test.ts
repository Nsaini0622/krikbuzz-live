import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
} from "vitest";

import { prisma } from "../src/config/database";

import {
  formatOvers,
  strikeRate,
  economyRate,
  getScorecard,
} from "../src/services/scorecard.service";

import { seedDemoMatch } from "../src/services/match.service";
import { generateNextBall } from "../src/services/ball.service";

describe("Cricket statistics calculations", () => {
  it("formats zero overs", () => {
    expect(formatOvers(0)).toBe("0.0");
  });

  it("formats five deliveries", () => {
    expect(formatOvers(5)).toBe("0.5");
  });

  it("formats a complete over", () => {
    expect(formatOvers(6)).toBe("1.0");
  });

  it("formats incomplete overs", () => {
    expect(formatOvers(17)).toBe("2.5");
  });

  it("formats twenty overs", () => {
    expect(formatOvers(120)).toBe("20.0");
  });

  it("calculates strike rate", () => {
    expect(strikeRate(50, 25)).toBe(200);
  });

  it("rounds strike rate", () => {
    expect(strikeRate(10, 3)).toBe(333.33);
  });

  it("handles zero balls faced", () => {
    expect(strikeRate(0, 0)).toBe(0);
  });

  it("calculates bowling economy", () => {
    expect(economyRate(24, 18)).toBe(8);
  });

  it("handles zero legal balls", () => {
    expect(economyRate(0, 0)).toBe(0);
  });
});

describe("Persistent scorecard integration", () => {
  beforeAll(async () => {
    const url = new URL(
      process.env.DATABASE_URL ?? ""
    );

    if (
      url.hostname !== "localhost" ||
      url.pathname !== "/krikbuzz_test"
    ) {
      throw new Error(
        "Scorecard tests require krikbuzz_test"
      );
    }

    await prisma.match.deleteMany({
      where: { id: "demo" },
    });

    await seedDemoMatch();

    for (let index = 0; index < 6; index++) {
      await generateNextBall("demo", () => 0.5);
    }
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("returns the persisted match score", async () => {
    const data = await getScorecard("demo");

    expect(data.matchId).toBe("demo");
    expect(data.lastSeq).toBe(6);
    expect(data.innings[0].runs).toBe(6);
    expect(data.innings[0].overs).toBe("1.0");
  });

  it("calculates batting runs and balls", async () => {
    const data = await getScorecard("demo");

    const batting = data.innings[0].batting;

    expect(
      batting.reduce((sum, p) => sum + p.runs, 0)
    ).toBe(6);

    expect(
      batting.reduce((sum, p) => sum + p.balls, 0)
    ).toBe(6);
  });

  it("calculates bowling statistics", async () => {
    const data = await getScorecard("demo");

    const bowling = data.innings[0].bowling;

    expect(bowling[0].runs).toBe(6);
    expect(bowling[0].overs).toBe("1.0");
    expect(bowling[0].economy).toBe(6);
  });

  it("groups deliveries by over", async () => {
    const data = await getScorecard("demo");

    const over = data.innings[0].recentOvers[0];

    expect(over.runs).toBe(6);
    expect(over.legalBalls).toBe(6);
    expect(over.deliveries).toHaveLength(6);
  });

  it("rejects a missing match", async () => {
    await expect(
      getScorecard("missing-match")
    ).rejects.toThrow("Match not found");
  });

  it("rejects a missing cycle", async () => {
    await expect(
      getScorecard("demo", 999999)
    ).rejects.toThrow("Match cycle not found");
  });
});
import {
  describe,
  it,
  expect,
  beforeEach,
  afterAll,
} from "vitest";

import { prisma } from "../src/config/database";

import {
  seedDemoMatch,
} from "../src/services/match.service";

import {
  generateNextBall,
  getBallsSince,
} from "../src/services/ball.service";

describe("Persistent cricket simulator", () => {
  beforeEach(async () => {
    // Only run with the guarded test database.
    await prisma.match.deleteMany({
      where: { id: "demo" },
    });

    await seedDemoMatch();
  });

  afterAll(async () => {
    await prisma.match.deleteMany({
      where: { id: "demo" },
    });

    await prisma.$disconnect();
  });

  it("seeds 22 players without duplicates", async () => {
    await seedDemoMatch();

    const count = await prisma.player.count({
      where: { matchId: "demo" },
    });

    expect(count).toBe(22);
  });

  it("persists a generated delivery", async () => {
    const event = await generateNextBall(
      "demo",
      () => 0.5
    );

    const ball = await prisma.ball.findUnique({
      where: {
        matchId_seq: {
          matchId: "demo",
          seq: event.seq,
        },
      },
    });

    expect(ball).not.toBeNull();
    expect(event.seq).toBe(1);
    expect(event.scoreAfter).toBe(1);
  });

  it("updates match and innings consistently", async () => {
    const event = await generateNextBall(
      "demo",
      () => 0.9
    );

    const match = await prisma.match.findUnique({
      where: { id: "demo" },
    });

    const innings = await prisma.innings.findFirst({
      where: {
        matchId: "demo",
        cycle: 1,
        number: 1,
      },
    });

    expect(match?.runs).toBe(event.scoreAfter);
    expect(innings?.runs).toBe(event.scoreAfter);
    expect(match?.lastSeq).toBe(event.seq);
  });

  it("increments sequence for illegal balls", async () => {
    const first = await generateNextBall(
      "demo",
      () => 0.01
    );

    const second = await generateNextBall(
      "demo",
      () => 0.04
    );

    expect(first.seq).toBe(1);
    expect(second.seq).toBe(2);

    expect(second.legalBallsAfter).toBe(0);
    expect(second.scoreAfter).toBe(2);
  });

  it("returns balls after requested sequence", async () => {
    for (let i = 0; i < 3; i++) {
      await generateNextBall("demo", () => 0.5);
    }

    const balls = await getBallsSince("demo", 1);

    expect(balls.map((ball) => ball.seq))
      .toEqual([2, 3]);
  });

  it("starts second innings with correct target", async () => {
    await prisma.innings.updateMany({
      where: {
        matchId: "demo",
        cycle: 1,
        number: 1,
      },
      data: {
        runs: 150,
        legalBalls: 119,
      },
    });

    await prisma.match.update({
      where: { id: "demo" },
      data: {
        runs: 150,
        legalBalls: 119,
      },
    });

    const finalBall = await generateNextBall(
      "demo",
      () => 0.2
    );

    const nextBall = await generateNextBall(
      "demo",
      () => 0.5
    );

    expect(finalBall.innings).toBe(1);
    expect(nextBall.innings).toBe(2);

    expect(nextBall.match.target).toBe(151);
    expect(nextBall.seq).toBe(finalBall.seq + 1);
  });

  it("starts a new cycle without resetting sequence", async () => {
    await prisma.innings.updateMany({
      where: {
        matchId: "demo",
        cycle: 1,
        number: 1,
      },
      data: {
        runs: 150,
        legalBalls: 120,
        completed: true,
        endedAt: new Date(),
      },
    });

    await prisma.innings.create({
      data: {
        matchId: "demo",
        cycle: 1,
        number: 2,
        battingTeam: "Australia",
        bowlingTeam: "India",
        runs: 150,
        legalBalls: 90,
        target: 151,
      },
    });

    await prisma.match.update({
      where: { id: "demo" },
      data: {
        innings: 2,
        runs: 150,
        legalBalls: 90,
      },
    });

    const finalBall = await generateNextBall(
      "demo",
      () => 0.5
    );

    const newCycle = await generateNextBall(
      "demo",
      () => 0.5
    );

    expect(finalBall.match.lastResult)
      .toBe("Australia won by 10 wickets");

    expect(newCycle.cycle).toBe(2);
    expect(newCycle.innings).toBe(1);
    expect(newCycle.seq).toBe(finalBall.seq + 1);
  });

  it("handles concurrent generation safely", async () => {
    const results = await Promise.all([
      generateNextBall("demo", () => 0.5),
      generateNextBall("demo", () => 0.5),
    ]);

    const sequences = results
      .map((item) => item.seq)
      .sort((a, b) => a - b);

    expect(sequences).toEqual([1, 2]);

    const match = await prisma.match.findUnique({
      where: { id: "demo" },
    });

    expect(match?.lastSeq).toBe(2);
    expect(match?.runs).toBe(2);
  });
});
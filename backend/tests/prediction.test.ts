import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll,
} from "vitest";

import request from "supertest";

import {
  Role,
  PredictionStatus,
} from "@prisma/client";

import app from "../src/app";

import {
  prisma,
} from "../src/config/database";

import {
  seedDemoMatch,
} from "../src/services/match.service";

import {
  generateNextBall,
} from "../src/services/ball.service";

import {
  submitPrediction,
} from "../src/services/prediction.service";

import {
  settleOverPredictions,
} from "../src/predictions/prediction.settlement";

import {
  generateToken,
} from "../src/utils/jwt";

import {
  hashPassword,
} from "../src/utils/password";

const FAN_EMAIL =
  "phase6-fan@example.test";

const ADMIN_EMAIL =
  "phase6-admin@example.test";

const SECOND_FAN_EMAIL =
  "phase6-second@example.test";

let fanId: string;
let secondFanId: string;
let fanToken: string;
let adminToken: string;

function assertTestDatabase() {
  const url = new URL(
    process.env.DATABASE_URL ?? ""
  );

  if (
    url.hostname !== "localhost" ||
    url.pathname !== "/krikbuzz_test"
  ) {
    throw new Error(
      "Prediction tests require krikbuzz_test"
    );
  }
}

const input = {
  cycle: 1,
  innings: 1,
  over: 1,
  bucket: "6-10" as const,
};

describe("Prediction integration", () => {
  beforeAll(async () => {
    assertTestDatabase();

    await prisma.user.deleteMany({
      where: {
        email: {
          in: [
            FAN_EMAIL,
            ADMIN_EMAIL,
            SECOND_FAN_EMAIL,
          ],
        },
      },
    });

    const passwordHash =
      await hashPassword("TestCricket@123");

    const fan = await prisma.user.create({
      data: {
        name: "Phase Six Fan",
        email: FAN_EMAIL,
        passwordHash,
        role: Role.FAN,
      },
    });

    const admin = await prisma.user.create({
      data: {
        name: "Phase Six Admin",
        email: ADMIN_EMAIL,
        passwordHash,
        role: Role.ADMIN,
      },
    });

    const secondFan = await prisma.user.create({
      data: {
        name: "Second Fan",
        email: SECOND_FAN_EMAIL,
        passwordHash,
        role: Role.FAN,
      },
    });

    fanId = fan.id;
    secondFanId = secondFan.id;

    fanToken = generateToken(fan.id);
    adminToken = generateToken(admin.id);
  });

  beforeEach(async () => {
    assertTestDatabase();

    await prisma.match.deleteMany({
      where: {
        id: "demo",
      },
    });

    await seedDemoMatch();
  });

  afterAll(async () => {
    assertTestDatabase();

    await prisma.match.deleteMany({
      where: {
        id: "demo",
      },
    });

    await prisma.user.deleteMany({
      where: {
        email: {
          in: [
            FAN_EMAIL,
            ADMIN_EMAIL,
            SECOND_FAN_EMAIL,
          ],
        },
      },
    });

    await prisma.$disconnect();
  });

  it("returns an open prediction window", async () => {
    const response = await request(app)
      .get(
        "/api/matches/demo/predictions/window"
      );

    expect(response.status).toBe(200);

    expect(response.body.window.open).toBe(true);

    expect(response.body.window.over).toBe(1);
  });

  it("rejects unauthenticated predictions", async () => {
    const response = await request(app)
      .post("/api/matches/demo/predictions")
      .send(input);

    expect(response.status).toBe(401);
  });

  it("rejects admin predictions", async () => {
    const response = await request(app)
      .post("/api/matches/demo/predictions")
      .set(
        "Authorization",
        `Bearer ${adminToken}`
      )
      .send(input);

    expect(response.status).toBe(403);
  });

  it("accepts a valid fan prediction", async () => {
    const response = await request(app)
      .post("/api/matches/demo/predictions")
      .set(
        "Authorization",
        `Bearer ${fanToken}`
      )
      .send(input);

    expect(response.status).toBe(201);

    expect(
      response.body.prediction.status
    ).toBe("PENDING");
  });

  it("rejects an invalid bucket", async () => {
    const response = await request(app)
      .post("/api/matches/demo/predictions")
      .set(
        "Authorization",
        `Bearer ${fanToken}`
      )
      .send({
        ...input,
        bucket: "20+",
      });

    expect(response.status).toBe(400);
  });

  it("prevents duplicate predictions", async () => {
    await submitPrediction(
      fanId,
      "demo",
      input
    );

    const response = await request(app)
      .post("/api/matches/demo/predictions")
      .set(
        "Authorization",
        `Bearer ${fanToken}`
      )
      .send(input);

    expect(response.status).toBe(409);
  });

  it("rejects stale cycles", async () => {
    const response = await request(app)
      .post("/api/matches/demo/predictions")
      .set(
        "Authorization",
        `Bearer ${fanToken}`
      )
      .send({
        ...input,
        cycle: 99,
      });

    expect(response.status).toBe(409);
  });

  it("locks predictions on first delivery", async () => {
    const prediction = await submitPrediction(
      fanId,
      "demo",
      input
    );

    await generateNextBall(
      "demo",
      () => 0.5
    );

    const stored =
      await prisma.prediction.findUniqueOrThrow({
        where: {
          id: prediction.id,
        },
      });

    expect(stored.status).toBe(
      PredictionStatus.LOCKED
    );
  });

  it("locks even when first delivery is wide", async () => {
    const prediction = await submitPrediction(
      fanId,
      "demo",
      input
    );

    const ball = await generateNextBall(
      "demo",
      () => 0.01
    );

    expect(ball.isLegal).toBe(false);

    const stored =
      await prisma.prediction.findUniqueOrThrow({
        where: {
          id: prediction.id,
        },
      });

    expect(stored.status).toBe(
      PredictionStatus.LOCKED
    );

    const response = await request(app)
      .get(
        "/api/matches/demo/predictions/window"
      );

    expect(response.body.window.over).toBe(2);
  });

  it("rejects a prediction after the over starts", async () => {
    await generateNextBall(
      "demo",
      () => 0.5
    );

    const response = await request(app)
      .post("/api/matches/demo/predictions")
      .set(
        "Authorization",
        `Bearer ${fanToken}`
      )
      .send(input);

    expect(response.status).toBe(409);
  });

  it("allows prediction for the next over", async () => {
    await generateNextBall(
      "demo",
      () => 0.5
    );

    const result = await submitPrediction(
      fanId,
      "demo",
      {
        ...input,
        over: 2,
      }
    );

    expect(result.over).toBe(2);

    expect(result.status).toBe("PENDING");
  });

  it("awards 10 points for exact prediction", async () => {
    const prediction = await submitPrediction(
      fanId,
      "demo",
      input
    );

    for (let i = 0; i < 6; i++) {
      await generateNextBall(
        "demo",
        () => 0.5
      );
    }

    const stored =
      await prisma.prediction.findUniqueOrThrow({
        where: {
          id: prediction.id,
        },
      });

    expect(stored.status).toBe(
      PredictionStatus.SCORED
    );

    expect(stored.actualRuns).toBe(6);

    expect(stored.points).toBe(10);
  });

  it("includes extras in actual over runs", async () => {
    const prediction = await submitPrediction(
      fanId,
      "demo",
      input
    );

    await generateNextBall(
      "demo",
      () => 0.01
    );

    for (let i = 0; i < 6; i++) {
      await generateNextBall(
        "demo",
        () => 0.5
      );
    }

    const stored =
      await prisma.prediction.findUniqueOrThrow({
        where: {
          id: prediction.id,
        },
      });

    expect(stored.actualRuns).toBe(7);

    expect(stored.points).toBe(10);
  });

  it("awards adjacent bucket points", async () => {
    const prediction = await submitPrediction(
      fanId,
      "demo",
      {
        ...input,
        bucket: "0-5",
      }
    );

    for (let i = 0; i < 6; i++) {
      await generateNextBall(
        "demo",
        () => 0.5
      );
    }

    const stored =
      await prisma.prediction.findUniqueOrThrow({
        where: {
          id: prediction.id,
        },
      });

    expect(stored.points).toBe(3);
  });

  it("does not settle the same prediction twice", async () => {
    await submitPrediction(
      fanId,
      "demo",
      input
    );

    for (let i = 0; i < 6; i++) {
      await generateNextBall(
        "demo",
        () => 0.5
      );
    }

    const result = await prisma.$transaction(
      (tx) =>
        settleOverPredictions(tx, {
          matchId: "demo",
          cycle: 1,
          innings: 1,
          over: 1,
        })
    );

    expect(result.settled).toBe(0);
  });

  it("prevents concurrent duplicate requests", async () => {
    const results = await Promise.allSettled([
      submitPrediction(
        fanId,
        "demo",
        input
      ),

      submitPrediction(
        fanId,
        "demo",
        input
      ),
    ]);

    expect(
      results.filter(
        (item) => item.status === "fulfilled"
      )
    ).toHaveLength(1);

    expect(
      await prisma.prediction.count({
        where: {
          userId: fanId,
          matchId: "demo",
        },
      })
    ).toBe(1);
  });

  it("coordinates concurrent ball and prediction", async () => {
    const results = await Promise.allSettled([
      submitPrediction(
        fanId,
        "demo",
        input
      ),

      generateNextBall(
        "demo",
        () => 0.5
      ),
    ]);

    expect(results[1].status).toBe("fulfilled");

    const stored =
      await prisma.prediction.findFirst({
        where: {
          userId: fanId,
          matchId: "demo",
        },
      });

    if (results[0].status === "fulfilled") {
      expect(stored?.status).toBe(
        PredictionStatus.LOCKED
      );
    } else {
      expect(stored).toBeNull();
    }
  });

  it("cancels incomplete-over predictions", async () => {
    const prediction = await submitPrediction(
      fanId,
      "demo",
      input
    );

    await prisma.innings.update({
      where: {
        matchId_cycle_number: {
          matchId: "demo",
          cycle: 1,
          number: 1,
        },
      },
      data: {
        wickets: 9,
        strikerIndex: 9,
        nonStrikerIndex: 10,
        nextBatterIndex: 11,
      },
    });

    await prisma.match.update({
      where: {
        id: "demo",
      },
      data: {
        wickets: 9,
      },
    });

    await generateNextBall(
      "demo",
      () => 0.1
    );

    const stored =
      await prisma.prediction.findUniqueOrThrow({
        where: {
          id: prediction.id,
        },
      });

    expect(stored.status).toBe(
      PredictionStatus.CANCELLED
    );

    expect(stored.points).toBe(0);
  });

  it("returns only the authenticated fan history", async () => {
    await submitPrediction(
      fanId,
      "demo",
      input
    );

    await submitPrediction(
      secondFanId,
      "demo",
      input
    );

    const response = await request(app)
      .get(
        "/api/matches/demo/predictions/me"
      )
      .set(
        "Authorization",
        `Bearer ${fanToken}`
      );

    expect(response.status).toBe(200);

    expect(
      response.body.predictions
    ).toHaveLength(1);
  });

  it("ranks fans by scored points", async () => {
    await submitPrediction(
      fanId,
      "demo",
      input
    );

    await submitPrediction(
      secondFanId,
      "demo",
      {
        ...input,
        bucket: "0-5",
      }
    );

    for (let i = 0; i < 6; i++) {
      await generateNextBall(
        "demo",
        () => 0.5
      );
    }

    const response = await request(app)
      .get(
        "/api/matches/demo/leaderboard"
      );

    expect(response.status).toBe(200);

    expect(
      response.body.leaderboard[0].userId
    ).toBe(fanId);

    expect(
      response.body.leaderboard[0].points
    ).toBe(10);

    expect(
      response.body.leaderboard[1].points
    ).toBe(3);
  });
});
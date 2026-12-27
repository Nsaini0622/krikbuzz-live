import {
  beforeAll,
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import request from "supertest";

vi.mock("../src/ai/groq.service", () => ({
  generateAIJson: vi.fn(
    async () => ({
      factIds: ["score"],
    })
  ),
}));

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
  generateAIJson,
} from "../src/ai/groq.service";

import {
  enhanceBallCommentary,
} from "../src/ai/commentary.service";

import {
  generateInningsSummary,
} from "../src/ai/innings-summary.service";

const mockAI = vi.mocked(generateAIJson);

beforeAll(async () => {
  const url = new URL(
    process.env.DATABASE_URL ?? ""
  );

  if (
    url.hostname !== "localhost" ||
    url.pathname !== "/krikbuzz_test"
  ) {
    throw new Error(
      "Tests must use krikbuzz_test"
    );
  }

  await seedDemoMatch();
});

beforeEach(() => {
  mockAI.mockReset();

  mockAI.mockResolvedValue({
    factIds: ["score"],
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("AI API integration", () => {
  it("answers a match question", async () => {
    const response = await request(app)
      .post("/api/matches/demo/ask")
      .send({
        question:
          "What is the current score?",
      });

    expect(response.status).toBe(200);

    expect(
      typeof response.body.answer
    ).toBe("string");

    expect(
      response.body.source
    ).toBe("ai-grounded");
  });

  it("rejects empty questions", async () => {
    const response = await request(app)
      .post("/api/matches/demo/ask")
      .send({
        question: "",
      });

    expect(response.status).toBe(400);
  });

  it("rejects oversized questions", async () => {
    const response = await request(app)
      .post("/api/matches/demo/ask")
      .send({
        question: "a".repeat(301),
      });

    expect(response.status).toBe(400);
  });

  it("rejects unknown matches", async () => {
    const response = await request(app)
      .post("/api/matches/unknown/ask")
      .send({
        question:
          "What is the current score?",
      });

    expect(response.status).toBe(404);
  });

  it("falls back when AI fails", async () => {
    mockAI.mockRejectedValueOnce(
      new Error("Provider unavailable")
    );

    const response = await request(app)
      .post("/api/matches/demo/ask")
      .send({
        question:
          "What is the current score?",
      });

    expect(response.status).toBe(200);

    expect(response.body.source)
      .toBe("database");
  });

  it("does not invent future results", async () => {
    const response = await request(app)
      .post("/api/matches/demo/ask")
      .send({
        question: "Who will win tomorrow?",
      });

    expect(response.status).toBe(200);

    expect(response.body.answer)
      .toContain("don't have enough");

    expect(mockAI).not.toHaveBeenCalled();
  });

  it("returns innings summaries", async () => {
    const response = await request(app)
      .get("/api/matches/demo/summaries");

    expect(response.status).toBe(200);

    expect(
      Array.isArray(response.body.summaries)
    ).toBe(true);
  });

  it("persists AI commentary and publishes update", async () => {
    const ball = await generateNextBall(
      "demo",
      () => 0.5
    );

    mockAI.mockResolvedValueOnce({
      option: 0,
    });

    const publish = vi.fn();

    await enhanceBallCommentary(
      ball.id,
      publish
    );

    const saved = await prisma.ball.findUnique({
      where: {
        id: ball.id,
      },
    });

    expect(saved?.commentarySource)
      .toBe("ai");

    expect(publish).toHaveBeenCalledWith(
      "demo",
      expect.objectContaining({
        type: "commentary_updated",
        ballId: ball.id,
        seq: ball.seq,
      })
    );
  });

  it("preserves fallback when AI commentary fails", async () => {
    const ball = await generateNextBall(
      "demo",
      () => 0.5
    );

    mockAI.mockRejectedValueOnce(
      new Error("AI unavailable")
    );

    await enhanceBallCommentary(
      ball.id,
      vi.fn()
    );

    const saved = await prisma.ball.findUnique({
      where: {
        id: ball.id,
      },
    });

    expect(saved?.commentarySource)
      .toBe("template");

    expect(saved?.commentary).toBeTruthy();
  });

  it("persists exactly three innings highlights", async () => {
    const match = await prisma.match.findUniqueOrThrow({
      where: {
        id: "demo",
      },
    });

    const innings =
      await prisma.innings.findUniqueOrThrow({
        where: {
          matchId_cycle_number: {
            matchId: "demo",
            cycle: match.currentCycle,
            number: match.innings,
          },
        },
      });

    await prisma.innings.update({
      where: {
        id: innings.id,
      },
      data: {
        completed: true,
      },
    });

    try {
      mockAI.mockResolvedValueOnce({
        order: [2, 0, 1],
      });

      await generateInningsSummary(
        "demo",
        match.currentCycle,
        match.innings,
        vi.fn()
      );

      const summary =
        await prisma.inningsSummary.findUnique({
          where: {
            matchId_cycle_innings: {
              matchId: "demo",
              cycle: match.currentCycle,
              innings: match.innings,
            },
          },
        });

      expect(summary?.source).toBe("ai");

      expect(
        Array.isArray(summary?.highlights)
      ).toBe(true);

      expect(summary?.highlights)
        .toHaveLength(3);
    } finally {
      await prisma.inningsSummary.deleteMany({
        where: {
          matchId: "demo",
          cycle: match.currentCycle,
          innings: match.innings,
        },
      });

      await prisma.innings.update({
        where: {
          id: innings.id,
        },
        data: {
          completed: innings.completed,
        },
      });
    }
  });
});
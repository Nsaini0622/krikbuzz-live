import { prisma } from "../config/database";
import { aiQueue } from "./ai-queue";
import { generateAIJson } from "./groq.service";

type Publisher = (
  matchId: string,
  event: unknown
) => void;

export async function generateInningsSummary(
  matchId: string,
  cycle: number,
  inningsNumber: number,
  publish: Publisher
): Promise<void> {

  // Phase 9 - Idempotency check

  const summaryIdentity = {
    matchId,
    cycle,
    innings: inningsNumber,
  };

  const existingSummary =
    await prisma.inningsSummary.findUnique({
      where: {
        matchId_cycle_innings: summaryIdentity,
      },
    });

  // Avoid generating an existing AI summary again.

  if (existingSummary?.source === "ai") {
    publish(matchId, {
      type: "innings_summary",
      matchId,
      summary: existingSummary,
    });

    return;
  }

  // Check whether the innings is completed.

  const innings = await prisma.innings.findUnique({
    where: {
      matchId_cycle_number: {
        matchId,
        cycle,
        number: inningsNumber,
      },
    },
  });

  if (!innings || !innings.completed) {
    return;
  }

  // Retrieve verified ball-by-ball data.

  const balls = await prisma.ball.findMany({
    where: {
      matchId,
      cycle,
      innings: inningsNumber,
    },
    include: {
      batter: true,
      bowler: true,
    },
    orderBy: {
      seq: "asc",
    },
  });

  const fours = balls.filter(
    b => b.batterRuns === 4
  ).length;

  const sixes = balls.filter(
    b => b.batterRuns === 6
  ).length;

  const batting = new Map<string, number>();

  for (const ball of balls) {
    const name = ball.batter.name;

    batting.set(
      name,
      (batting.get(name) ?? 0) +
        ball.batterRuns
    );
  }

  const ranked = [...batting.entries()]
    .sort((a, b) => b[1] - a[1]);

  const overs =
    `${Math.floor(innings.legalBalls / 6)}.` +
    `${innings.legalBalls % 6}`;

  const highest = ranked[0]?.[1];

  const leaders = ranked
    .filter(item => item[1] === highest)
    .map(item => item[0]);

  // Generate verified highlights.

  const highlights = [
    `${innings.battingTeam} finished on ` +
      `${innings.runs}/${innings.wickets} ` +
      `after ${overs} overs.`,

    leaders.length > 0
      ? `${leaders.join(" and ")} ` +
        `${leaders.length === 1 ? "was" : "were"} ` +
        `the top scorer(s) with ${highest} runs each.`
      : "No batting runs were recorded.",

    `The innings included ${fours} fours ` +
      `and ${sixes} sixes.`,
  ];

  let orderedHighlights = highlights;
  let source = "template";

  // AI-assisted highlight ordering.

  try {
    const response = await generateAIJson({
      system: `
Arrange the three verified cricket highlights
in the most interesting order.

Return only JSON:
{"order":[0,1,2]}

Use each index exactly once.
Do not generate additional facts.
      `.trim(),

      input: {
        highlights,
      },

      maxTokens: 50,
    });

    if (
      typeof response === "object" &&
      response !== null &&
      "order" in response &&
      Array.isArray(response.order)
    ) {
      const order = response.order;

      if (
        order.length === 3 &&
        new Set(order).size === 3 &&
        order.every(
          n => Number.isInteger(n) &&
            n >= 0 && n <= 2
        )
      ) {
        orderedHighlights = order.map(
          n => highlights[n]
        );

        source = "ai";
      }
    }
  } catch {
    // Keep verified highlights if AI fails.
  }

  // Phase 9 - Safe database persistence.
  // Never overwrite an existing AI summary
  // with a template fallback.

  const summary = await prisma.$transaction(
    async tx => {
      await tx.inningsSummary.upsert({
        where: {
          matchId_cycle_innings: summaryIdentity,
        },

        create: {
          ...summaryIdentity,
          highlights: orderedHighlights,
          source,
        },

        update: {},
      });

      await tx.inningsSummary.updateMany({
        where: {
          ...summaryIdentity,

          source: {
            not: "ai",
          },
        },

        data: {
          highlights: orderedHighlights,
          source,
        },
      });

      return tx.inningsSummary.findUniqueOrThrow({
        where: {
          matchId_cycle_innings: summaryIdentity,
        },
      });
    }
  );

  // Broadcast the persisted summary.

  publish(matchId, {
    type: "innings_summary",
    matchId,
    summary,
  });
}

// Preserve the Phase 8 local queue.
// Used when Redis is disabled.

export function queueInningsSummary(
  matchId: string,
  cycle: number,
  innings: number,
  publish: Publisher
): boolean {
  return aiQueue.enqueue(async () => {
    await generateInningsSummary(
      matchId,
      cycle,
      innings,
      publish
    );
  });
}
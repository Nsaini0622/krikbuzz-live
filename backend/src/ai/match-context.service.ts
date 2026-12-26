import { prisma } from "../config/database";
import { ApiError } from "../utils/api-error";

export interface MatchFact {
  id: string;
  topic: string;
  text: string;
}

export async function getMatchContext(
  matchId: string
) {
  return prisma.$transaction(async (tx) => {
    const match = await tx.match.findUnique({
      where: {
        id: matchId,
      },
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

    const balls = await tx.ball.findMany({
      where: {
        matchId,
        cycle: match.currentCycle,
        innings: match.innings,
      },
      orderBy: {
        seq: "asc",
      },
      include: {
        batter: true,
        bowler: true,
        dismissedPlayer: true,
      },
    });

    const overs =
      `${Math.floor(match.legalBalls / 6)}.${match.legalBalls % 6}`;

    const runRate = match.legalBalls > 0
      ? (
          match.runs /
          (match.legalBalls / 6)
        ).toFixed(2)
      : "0.00";

    const facts: MatchFact[] = [
      {
        id: "score",
        topic: "current score runs wickets overs",
        text:
          `${innings?.battingTeam ?? "Batting team"} ` +
          `is ${match.runs}/${match.wickets} ` +
          `after ${overs} overs.`,
      },
      {
        id: "run_rate",
        topic: "current run rate CRR",
        text: `The current run rate is ${runRate}.`,
      },
      {
        id: "teams",
        topic: "teams playing match",
        text: `${match.teamA} vs ${match.teamB}.`,
      },
      {
        id: "innings",
        topic: "current innings cycle",
        text:
          `The demo is in cycle ${match.currentCycle}, ` +
          `innings ${match.innings}.`,
      },
    ];

    if (
      innings?.target !== null &&
      innings?.target !== undefined
    ) {
      const remainingRuns = Math.max(
        0,
        innings.target - match.runs
      );

      const remainingBalls = Math.max(
        0,
        120 - match.legalBalls
      );

      facts.push({
        id: "target",
        topic: "target runs required chase",
        text:
          `The target is ${innings.target}. ` +
          `${remainingRuns} runs are needed ` +
          `from ${remainingBalls} remaining legal balls.`,
      });

      if (
        remainingBalls > 0 &&
        !innings.completed
      ) {
        facts.push({
          id: "required_rate",
          topic: "required run rate RRR",
          text:
            `The required run rate is ` +
            `${(
              remainingRuns /
              (remainingBalls / 6)
            ).toFixed(2)}.`,
        });
      }
    }

    const lastBall = balls[balls.length - 1];

    if (lastBall) {
      facts.push({
        id: "last_ball",
        topic: "last ball latest delivery",
        text:
          `On the latest delivery, ` +
          `${lastBall.batter.name} faced ` +
          `${lastBall.bowler.name}. ` +
          `${lastBall.totalRuns} run(s) were added.` +
          (
            lastBall.isWicket
              ? " A wicket fell."
              : ""
          ),
      });
    }

    const wickets = balls.filter(
      (ball) => ball.isWicket
    );

    const lastWicket = wickets[wickets.length - 1];

    if (lastWicket) {
      facts.push({
        id: "last_wicket",
        topic: "last wicket dismissed out",
        text:
          `${lastWicket.dismissedPlayer?.name ??
            lastWicket.batter.name} ` +
          `was the most recent dismissal ` +
          `in this innings.`,
      });
    }

    const batting = new Map<string, number>();

    for (const ball of balls) {
      const name = ball.batter.name;

      batting.set(
        name,
        (batting.get(name) ?? 0) +
          ball.batterRuns
      );
    }

    let playerIndex = 0;

    for (const [name, runs] of batting) {
      facts.push({
        id: `batter_${playerIndex++}`,
        topic: `batter player runs ${name}`,
        text:
          `${name} has scored ${runs} runs ` +
          `in the current innings.`,
      });
    }

    const ranked = [...batting.entries()]
      .sort((a, b) => b[1] - a[1]);

    if (ranked.length > 0) {
      const highest = ranked[0][1];

      const leaders = ranked
        .filter((item) => item[1] === highest)
        .map((item) => item[0]);

      facts.push({
        id: "top_scorer",
        topic: "top scorer highest runs best batter",
        text:
          `${leaders.join(" and ")} ` +
          `${leaders.length === 1 ? "leads" : "lead"} ` +
          `the current innings with ${highest} runs each.`,
      });
    }

    facts.push({
      id: "boundaries",
      topic: "boundaries fours sixes",
      text:
        `The current innings has ` +
        `${balls.filter(b => b.batterRuns === 4).length} fours ` +
        `and ${balls.filter(b => b.batterRuns === 6).length} sixes.`,
    });

    if (match.lastResult) {
      facts.push({
        id: "previous_result",
        topic: "previous completed match result winner",
        text:
          `The latest completed demo result was: ` +
          `${match.lastResult}.`,
      });
    }

    return {
      matchId,
      cycle: match.currentCycle,
      innings: match.innings,
      lastSeq: match.lastSeq,
      facts,
    };
  }, {
    isolationLevel: "RepeatableRead",
  });
}
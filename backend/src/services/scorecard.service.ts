import { Prisma } from "@prisma/client";
import { prisma } from "../config/database";
import { ApiError } from "../utils/api-error";

export function formatOvers(balls: number): string {
  return `${Math.floor(balls / 6)}.${balls % 6}`;
}

export function roundRate(value: number): number {
  return Number(value.toFixed(2));
}

export function strikeRate(
  runs: number,
  balls: number
): number {
  return balls > 0
    ? roundRate((runs / balls) * 100)
    : 0;
}

export function economyRate(
  runs: number,
  balls: number
): number {
  return balls > 0
    ? roundRate((runs * 6) / balls)
    : 0;
}

interface BatterStats {
  id: string;
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  dismissal: string;
  isOut: boolean;
  hasBatted: boolean;
  isStriker: boolean;
  isNonStriker: boolean;
}

interface BowlerStats {
  id: string;
  name: string;
  legalBalls: number;
  overs: string;
  maidens: number;
  runs: number;
  wickets: number;
  wides: number;
  noBalls: number;
  economy: number;
}

interface OverStats {
  over: number;
  runs: number;
  wickets: number;
  legalBalls: number;
  bowler: string;
  bowlerId: string;
  bowlerRuns: number;
  deliveries: {
    seq: number;
    label: string;
    isWicket: boolean;
    isLegal: boolean;
  }[];
}

export async function getScorecard(
  matchId: string,
  requestedCycle?: number
) {
  return prisma.$transaction(
    async (tx) => {
      const match = await tx.match.findUnique({
        where: { id: matchId },
      });

      if (!match) {
        throw new ApiError(404, "Match not found");
      }

      const cycle = requestedCycle ?? match.currentCycle;

      const inningsList = await tx.innings.findMany({
        where: { matchId, cycle },
        orderBy: { number: "asc" },
      });

      if (inningsList.length === 0) {
        throw new ApiError(404, "Match cycle not found");
      }

      const players = await tx.player.findMany({
        where: { matchId },
        orderBy: { battingOrder: "asc" },
      });

      const balls = await tx.ball.findMany({
        where: { matchId, cycle },
        orderBy: { seq: "asc" },
        include: {
          batter: true,
          bowler: true,
          dismissedPlayer: true,
        },
      });

      const innings = inningsList.map((item) => {
        const battingPlayers = players.filter(
          (p) => p.team === item.battingTeam
        );

        const bowlingPlayers = players.filter(
          (p) => p.team === item.bowlingTeam
        );

        const deliveries = balls.filter(
          (ball) => ball.innings === item.number
        );

        const batters = new Map<string, BatterStats>();
        const bowlers = new Map<string, BowlerStats>();
        const overs = new Map<number, OverStats>();

        battingPlayers.forEach((player, index) => {
          const isStriker =
            !item.completed && index === item.strikerIndex;

          const isNonStriker =
            !item.completed && index === item.nonStrikerIndex;

          batters.set(player.id, {
            id: player.id,
            name: player.name,
            runs: 0,
            balls: 0,
            fours: 0,
            sixes: 0,
            strikeRate: 0,
            dismissal: "Did not bat",
            isOut: false,
            hasBatted: index < item.nextBatterIndex,
            isStriker,
            isNonStriker,
          });
        });

        bowlingPlayers.forEach((player) => {
          bowlers.set(player.id, {
            id: player.id,
            name: player.name,
            legalBalls: 0,
            overs: "0.0",
            maidens: 0,
            runs: 0,
            wickets: 0,
            wides: 0,
            noBalls: 0,
            economy: 0,
          });
        });

        const extras = {
          wides: 0,
          noBalls: 0,
          byes: 0,
          legByes: 0,
          total: 0,
        };

        for (const ball of deliveries) {
          const batter = batters.get(ball.batterId);
          const bowler = bowlers.get(ball.bowlerId);

          const bowlerRuns =
            ball.batterRuns +
            (
              ball.extraType === "WIDE" ||
              ball.extraType === "NO_BALL"
                ? ball.extraRuns
                : 0
            );

          if (batter) {
            batter.hasBatted = true;
            batter.runs += ball.batterRuns;

            if (ball.isLegal) batter.balls++;

            if (ball.batterRuns === 4) batter.fours++;
            if (ball.batterRuns === 6) batter.sixes++;
          }

          if (bowler) {
            bowler.runs += bowlerRuns;

            if (ball.isLegal) bowler.legalBalls++;

            if (ball.extraType === "WIDE") {
              bowler.wides += ball.extraRuns;
            }

            if (ball.extraType === "NO_BALL") {
              bowler.noBalls += ball.extraRuns;
            }
          }

          extras.total += ball.extraRuns;

          switch (ball.extraType) {
            case "WIDE":
              extras.wides += ball.extraRuns;
              break;
            case "NO_BALL":
              extras.noBalls += ball.extraRuns;
              break;
            case "BYE":
              extras.byes += ball.extraRuns;
              break;
            case "LEG_BYE":
              extras.legByes += ball.extraRuns;
              break;
          }

          if (ball.isWicket) {
            const dismissed = batters.get(
              ball.dismissedPlayerId ?? ball.batterId
            );

            if (dismissed) {
              dismissed.isOut = true;
              dismissed.hasBatted = true;
              dismissed.dismissal =
                `${ball.wicketType ?? "Out"} · ${ball.bowler.name}`;
            }

            const wicketType =
              ball.wicketType?.toLowerCase() ?? "";

            if (
              bowler &&
              ["bowled", "caught", "lbw", "stumped",
                "hit wicket"].includes(wicketType)
            ) {
              bowler.wickets++;
            }
          }

          let over = overs.get(ball.over);

          if (!over) {
            over = {
              over: ball.over,
              runs: 0,
              wickets: 0,
              legalBalls: 0,
              bowler: ball.bowler.name,
              bowlerId: ball.bowlerId,
              bowlerRuns: 0,
              deliveries: [],
            };

            overs.set(ball.over, over);
          }

          over.runs += ball.totalRuns;
          over.bowlerRuns += bowlerRuns;

          if (ball.isLegal) over.legalBalls++;
          if (ball.isWicket) over.wickets++;

          let label = String(ball.totalRuns);

          if (ball.isWicket) label = "W";
          else if (ball.extraType === "WIDE") label = "Wd";
          else if (ball.extraType === "NO_BALL") label = "Nb";
          else if (ball.extraType === "BYE") {
            label = `${ball.extraRuns}B`;
          } else if (ball.extraType === "LEG_BYE") {
            label = `${ball.extraRuns}Lb`;
          }

          over.deliveries.push({
            seq: ball.seq,
            label,
            isWicket: ball.isWicket,
            isLegal: ball.isLegal,
          });
        }

        for (const over of overs.values()) {
          if (
            over.legalBalls === 6 &&
            over.bowlerRuns === 0
          ) {
            const bowler = bowlers.get(over.bowlerId);

            if (bowler) bowler.maidens++;
          }
        }

        const batting = Array.from(batters.values()).map(
          (batter) => ({
            ...batter,
            strikeRate: strikeRate(
              batter.runs,
              batter.balls
            ),
            dismissal: batter.isOut
              ? batter.dismissal
              : batter.hasBatted
                ? "Not out"
                : "Did not bat",
          })
        );

        const bowling = Array.from(bowlers.values())
          .filter(
            (bowler) =>
              bowler.legalBalls > 0 ||
              bowler.wides > 0 ||
              bowler.noBalls > 0
          )
          .map((bowler) => ({
            ...bowler,
            overs: formatOvers(bowler.legalBalls),
            economy: economyRate(
              bowler.runs,
              bowler.legalBalls
            ),
          }));

        return {
          number: item.number,
          battingTeam: item.battingTeam,
          bowlingTeam: item.bowlingTeam,
          runs: item.runs,
          wickets: item.wickets,
          legalBalls: item.legalBalls,
          overs: formatOvers(item.legalBalls),
          runRate: economyRate(
            item.runs,
            item.legalBalls
          ),
          target: item.target,
          completed: item.completed,
          extras,
          batting,
          bowling,
          recentOvers: Array.from(overs.values())
            .sort((a, b) => b.over - a.over)
            .slice(0, 5),
        };
      });

      return {
        matchId,
        cycle,
        lastSeq: match.lastSeq,
        currentCycle: match.currentCycle,
        currentInnings: match.innings,
        innings,
      };
    },
    {
      isolationLevel:
        Prisma.TransactionIsolationLevel.RepeatableRead,
      timeout: 10000,
    }
  );
}
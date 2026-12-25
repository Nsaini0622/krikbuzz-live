import { MatchStatus } from "@prisma/client";
import { prisma } from "../config/database";
import { TEAMS } from "../simulator/teams";

export async function seedDemoMatch() {
  return prisma.$transaction(async (tx) => {
    const match = await tx.match.upsert({
      where: { id: "demo" },

      update: {},

      create: {
        id: "demo",
        name: "India vs Australia",
        teamA: "India",
        teamB: "Australia",
        status: MatchStatus.LIVE,
        currentCycle: 1,
        innings: 1,
        lastSeq: 0,
        runs: 0,
        wickets: 0,
        legalBalls: 0,
      },
    });

    for (const team of TEAMS) {
      for (const [index, name] of team.players.entries()) {
        await tx.player.upsert({
          where: {
            matchId_team_battingOrder: {
              matchId: match.id,
              team: team.name,
              battingOrder: index + 1,
            },
          },

          update: {},

          create: {
            matchId: match.id,
            team: team.name,
            name,
            battingOrder: index + 1,
          },
        });
      }
    }

    await tx.innings.upsert({
      where: {
        matchId_cycle_number: {
          matchId: match.id,
          cycle: match.currentCycle,
          number: match.innings,
        },
      },

      update: {},

      create: {
        matchId: match.id,
        cycle: match.currentCycle,
        number: match.innings,
        battingTeam:
          match.innings === 1
            ? match.teamA
            : match.teamB,
        bowlingTeam:
          match.innings === 1
            ? match.teamB
            : match.teamA,
      },
    });

    return match;
  });
}
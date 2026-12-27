import { prisma } from "../config/database";
import { serializeBall } from "./ball.service";

export const REPLAY_BATCH_SIZE = 250;

export async function getLatestSequence(
  matchId: string
): Promise<number | null> {
  const match = await prisma.match.findUnique({
    where: {
      id: matchId,
    },
    select: {
      lastSeq: true,
    },
  });

  return match?.lastSeq ?? null;
}

export async function getReplayBatch(
  matchId: string,
  since: number,
  until: number
) {
  const balls = await prisma.ball.findMany({
    where: {
      matchId,
      seq: {
        gt: since,
        lte: until,
      },
    },
    orderBy: {
      seq: "asc",
    },
    take: REPLAY_BATCH_SIZE,
    include: {
      batter: true,
      bowler: true,
      dismissedPlayer: true,
    },
  });

  return balls.map((ball) => serializeBall(ball));
}
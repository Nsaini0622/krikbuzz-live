import type {
  Request,
  Response,
} from "express";

import { prisma } from "../config/database";
import { ApiError } from "../utils/api-error";

import {
  getMatchSnapshot,
  getBallsSince,
  getRecentBalls,
} from "../services/ball.service";

import {
  simulateBall,
} from "../simulator/simulator.service";

function getMatchId(req: Request): string {
  const id = req.params.id;

  if (typeof id !== "string" || !id.trim()) {
    throw new ApiError(400, "Invalid match ID");
  }

  return id;
}

export async function listMatches(
  _req: Request,
  res: Response
) {
  const matches = await prisma.match.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });

  res.json({ matches });
}

export async function getMatch(
  req: Request,
  res: Response
) {
  const match = await getMatchSnapshot(
    getMatchId(req)
  );

  res.json({ match });
}

export async function listBalls(
  req: Request,
  res: Response
) {
  const matchId = getMatchId(req);

  const raw = req.query.since ?? "0";

  if (
    typeof raw !== "string" ||
    !/^\d+$/.test(raw)
  ) {
    throw new ApiError(400, "Invalid sequence");
  }

  const since = Number(raw);

  if (!Number.isSafeInteger(since)) {
    throw new ApiError(400, "Invalid sequence");
  }

  const balls = await getBallsSince(
    matchId,
    since
  );

  res.json({ balls });
}

export async function recentBalls(
  req: Request,
  res: Response
) {
  const matchId = getMatchId(req);

  await getMatchSnapshot(matchId);

  const balls = await getRecentBalls(matchId);

  res.json({ balls });
}

export async function simulate(
  req: Request,
  res: Response
) {
  const matchId = getMatchId(req);

  if (matchId !== "demo") {
    throw new ApiError(
      404,
      "Simulator only supports the demo match"
    );
  }

  const ball = await simulateBall(matchId);

  res.status(200).json({
    authorized: true,
    matchId,
    ball,
  });
}
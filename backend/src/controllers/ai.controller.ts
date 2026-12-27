import type {
  Request,
  Response,
} from "express";

import { prisma } from "../config/database";
import { ApiError } from "../utils/api-error";
import { askQuestionSchema } from "../validators/ask.validator";
import { askMatch } from "../ai/ask.service";

function getMatchId(req: Request): string {
  const id = req.params.id;

  if (typeof id !== "string" || !id) {
    throw new ApiError(400, "Invalid match ID");
  }

  return id;
}

export async function askMatchController(
  req: Request,
  res: Response
) {
  const matchId = getMatchId(req);

  const { question } =
    askQuestionSchema.parse(req.body);

  const result = await askMatch(
    matchId,
    question
  );

  res.status(200).json(result);
}

export async function inningsSummaryController(
  req: Request,
  res: Response
) {
  const matchId = getMatchId(req);

  const match = await prisma.match.findUnique({
    where: {
      id: matchId,
    },
  });

  if (!match) {
    throw new ApiError(404, "Match not found");
  }

  const summaries =
    await prisma.inningsSummary.findMany({
      where: {
        matchId,
      },
      orderBy: [
        { cycle: "desc" },
        { innings: "desc" },
      ],
      take: 10,
    });

  res.status(200).json({
    summaries,
  });
}
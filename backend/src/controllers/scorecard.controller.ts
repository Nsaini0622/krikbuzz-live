import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { getScorecard } from "../services/scorecard.service";
import { ApiError } from "../utils/api-error";

export async function scorecardController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const matchId = req.params.id;

    if (typeof matchId !== "string" || !matchId) {
      throw new ApiError(400, "Invalid match ID");
    }

    let cycle: number | undefined;

    if (req.query.cycle !== undefined) {
      const raw = req.query.cycle;

      if (
        typeof raw !== "string" ||
        !/^\d+$/.test(raw)
      ) {
        throw new ApiError(400, "Invalid cycle");
      }

      cycle = Number(raw);

      if (!Number.isSafeInteger(cycle) || cycle < 1) {
        throw new ApiError(400, "Invalid cycle");
      }
    }

    const scorecard = await getScorecard(matchId, cycle);

    res.status(200).json({ scorecard });
  } catch (error) {
    next(error);
  }
}
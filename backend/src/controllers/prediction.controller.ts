import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { ApiError } from "../utils/api-error";

import {
  predictionSchema,
} from "../validators/prediction.validator";

import {
  submitPrediction,
  fetchPredictionWindow,
  getPredictionHistory,
} from "../services/prediction.service";

import {
  getLeaderboard,
} from "../services/leaderboard.service";

function getMatchId(req: Request): string {
  const id = req.params.id;

  if (typeof id !== "string" || !id) {
    throw new ApiError(400, "Invalid match ID");
  }

  return id;
}

export async function createPrediction(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      throw new ApiError(
        401,
        "Authentication required"
      );
    }

    const input = predictionSchema.parse(
      req.body
    );

    const prediction = await submitPrediction(
      req.user.id,
      getMatchId(req),
      input
    );

    res.status(201).json({
      prediction,
    });
  } catch (error) {
    next(error);
  }
}

export async function predictionWindow(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const window = await fetchPredictionWindow(
      getMatchId(req)
    );

    res.status(200).json({
      window,
    });
  } catch (error) {
    next(error);
  }
}

export async function predictionHistory(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      throw new ApiError(
        401,
        "Authentication required"
      );
    }

    const predictions =
      await getPredictionHistory(
        req.user.id,
        getMatchId(req)
      );

    res.status(200).json({
      predictions,
    });
  } catch (error) {
    next(error);
  }
}

export async function leaderboardController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await getLeaderboard(
      getMatchId(req)
    );

    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
}
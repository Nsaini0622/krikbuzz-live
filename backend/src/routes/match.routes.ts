import { Router } from "express";
import { Role } from "@prisma/client";
import { scorecardController } from "../controllers/scorecard.controller";

import {
  postChat,
  chatHistory,
} from "../controllers/chat.controller";

import {
  createPrediction,
  predictionWindow,
  predictionHistory,
  leaderboardController,
} from "../controllers/prediction.controller";

import {
  authenticate,
} from "../middleware/auth.middleware";

import {
  requireRole,
} from "../middleware/role.middleware";

import {
  listMatches,
  getMatch,
  listBalls,
  recentBalls,
  simulate,
} from "../controllers/match.controller";

const router = Router();

router.get("/", listMatches);

router.get("/:id", getMatch);

router.get("/:id/balls", listBalls);

router.get("/:id/recent-balls", recentBalls);

router.post(
  "/:id/simulate",
  authenticate,
  requireRole(Role.ADMIN),
  simulate
);

router.get("/:id/scorecard", scorecardController);

router.get(
  "/:id/predictions/window",
  predictionWindow
);

router.get(
  "/:id/predictions/me",
  authenticate,
  predictionHistory
);

router.post(
  "/:id/predictions",
  authenticate,
  requireRole(Role.FAN),
  createPrediction
);

router.get(
  "/:id/leaderboard",
  leaderboardController
);

// Fan chat history
router.get(
  "/:id/chat",
  chatHistory
);

// Send authenticated chat message
router.post(
  "/:id/chat",
  authenticate,
  postChat
);

export default router;
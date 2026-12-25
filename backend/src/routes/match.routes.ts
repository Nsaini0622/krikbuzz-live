import { Router } from "express";
import { Role } from "@prisma/client";
import { scorecardController } from "../controllers/scorecard.controller";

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

export default router;
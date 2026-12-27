
import { Router } from 'express'
import { rateLimit } from "express-rate-limit";

import {
  distributedRateLimit,
} from "../middleware/distributed-rate-limit";

import * as authController from '../controllers/auth.controller'

import {
  authenticate,
} from '../middleware/auth.middleware'

const router = Router()

const authLimiter = distributedRateLimit(
  "auth",
  20,
  15 * 60 * 1000
);

router.post(
  '/signup',
  authLimiter,
  authController.signup
)

router.post(
  '/login',
  authLimiter,
  authController.login
)

router.get(
  '/me',
  authenticate,
  authController.me
)

export default router


import { Router } from 'express'
import { rateLimit } from "express-rate-limit";

import * as authController from '../controllers/auth.controller'

import {
  authenticate,
} from '../middleware/auth.middleware'

const router = Router()

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,

  standardHeaders: 'draft-7',
  legacyHeaders: false,

  message: {
    error:
      'Too many authentication attempts. Please try again later.',
  },
})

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

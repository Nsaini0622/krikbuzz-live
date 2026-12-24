
import type {
  Request,
  Response,
} from 'express'

import * as authService from '../services/auth.service'

import {
  signupSchema,
  loginSchema,
} from '../validators/auth.validator'

import { ApiError } from '../utils/api-error'

export async function signup(
  req: Request,
  res: Response
): Promise<void> {
  const input = signupSchema.parse(req.body)

  const result = await authService.signup(input)

  res.status(201).json(result)
}

export async function login(
  req: Request,
  res: Response
): Promise<void> {
  const input = loginSchema.parse(req.body)

  const result = await authService.login(input)

  res.status(200).json(result)
}

export async function me(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new ApiError(
      401,
      'Authentication required'
    )
  }

  const user =
    await authService.getCurrentUser(
      req.user.id
    )

  res.status(200).json({
    user,
  })
}

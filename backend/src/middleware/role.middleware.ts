
import type { Role } from '@prisma/client'

import type {
  Request,
  Response,
  NextFunction,
} from 'express'

import { ApiError } from '../utils/api-error'

export function requireRole(
  ...allowedRoles: Role[]
) {
  return (
    req: Request,
    _res: Response,
    next: NextFunction
  ): void => {
    if (!req.user) {
      next(
        new ApiError(
          401,
          'Authentication required'
        )
      )
      return
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new ApiError(
          403,
          'You do not have permission'
        )
      )
      return
    }

    next()
  }
}

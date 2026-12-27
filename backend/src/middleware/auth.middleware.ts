
import type {
  Request,
  Response,
  NextFunction,
} from 'express'

import { prisma } from '../config/database'
import { verifyToken } from '../utils/jwt'
import { ApiError } from '../utils/api-error'

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const authorization =
    req.headers.authorization

  if (
    !authorization ||
    !authorization.startsWith('Bearer ')
  ) {
    next(
      new ApiError(
        401,
        'Authentication required'
      )
    )
    return
  }

  const token = authorization
    .slice(7)
    .trim()

  let userId: string

  try {
    const payload = verifyToken(token)
    userId = payload.sub
  } catch {
    next(
      new ApiError(
        401,
        'Invalid or expired token'
      )
    )
    return
  }

  try {
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    })

    if (!user) {
      next(
        new ApiError(
          401,
          'User account not found'
        )
      )
      return
    }

    req.user = user
    next()
  } catch (error) {
    next(error)
  }
}

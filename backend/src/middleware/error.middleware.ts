
import type {
  Request,
  Response,
  NextFunction,
} from 'express'

import { ZodError } from 'zod'
import { ApiError } from '../utils/api-error'
import { env } from '../config/env'

export function notFound(
  req: Request,
  res: Response
): void {
  res.status(404).json({
    error: 'Route not found',
    path: req.originalUrl,
  })
}

export function errorHandler(
  error: Error & { status?: number },
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  if (res.headersSent) {
    next(error)
    return
  }

  if (error instanceof ZodError) {
    res.status(400).json({
      error: 'Validation failed',
      details: error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    })
    return
  }

  if (error instanceof ApiError) {
    res.status(error.status).json({
      error: error.message,
    })
    return
  }

  const status =
    typeof error.status === 'number' &&
    error.status >= 400 &&
    error.status <= 599
      ? error.status
      : 500

  if (status >= 500) {
    console.error(error)
  }

  res.status(status).json({
    error:
      status >= 500
        ? 'Internal server error'
        : 'Invalid request',

    ...(env.NODE_ENV === 'development' && {
      message: error.message,
    }),
  })
}

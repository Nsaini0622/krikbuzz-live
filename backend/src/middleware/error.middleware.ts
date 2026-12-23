
import type {
  Request,
  Response,
  NextFunction,
} from 'express'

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

  console.error(error)

  const status =
    typeof error.status === 'number' &&
    error.status >= 400 &&
    error.status <= 599
      ? error.status
      : 500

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

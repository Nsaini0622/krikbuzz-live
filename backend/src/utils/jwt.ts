
import jwt from 'jsonwebtoken'
import { env } from '../config/env'

interface TokenPayload {
  sub: string
}

export function generateToken(
  userId: string
): string {
  return jwt.sign(
    {},
    env.JWT_SECRET,
    {
      subject: userId,
      algorithm: 'HS256',
      expiresIn: env.JWT_EXPIRES_IN,
      issuer: 'krikbuzz-live',
      audience: 'krikbuzz-api',
    }
  )
}

export function verifyToken(
  token: string
): TokenPayload {
  const decoded = jwt.verify(
    token,
    env.JWT_SECRET,
    {
      algorithms: ['HS256'],
      issuer: 'krikbuzz-live',
      audience: 'krikbuzz-api',
    }
  )

  if (
    typeof decoded === 'string' ||
    typeof decoded.sub !== 'string'
  ) {
    throw new Error('Invalid token payload')
  }

  return {
    sub: decoded.sub,
  }
}

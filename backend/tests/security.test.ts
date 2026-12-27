
import {
  describe,
  it,
  expect,
} from 'vitest'

import jwt from 'jsonwebtoken'

import {
  hashPassword,
  comparePassword,
} from '../src/utils/password'

import {
  generateToken,
  verifyToken,
} from '../src/utils/jwt'

import { env } from '../src/config/env'

describe('Password security', () => {
  it('hashes passwords instead of storing plaintext', async () => {
    const password = 'Cricket@12345'

    const hash = await hashPassword(password)

    expect(hash).not.toBe(password)
    expect(hash).toMatch(/^\$2[aby]\$/)
  })

  it('accepts the correct password', async () => {
    const hash = await hashPassword(
      'Cricket@12345'
    )

    expect(
      await comparePassword(
        'Cricket@12345',
        hash
      )
    ).toBe(true)
  })

  it('rejects an incorrect password', async () => {
    const hash = await hashPassword(
      'Cricket@12345'
    )

    expect(
      await comparePassword(
        'WrongPassword',
        hash
      )
    ).toBe(false)
  })
})

describe('JWT security', () => {
  it('generates and verifies a valid token', () => {
    const token = generateToken('test-user')

    expect(
      verifyToken(token).sub
    ).toBe('test-user')
  })

  it('rejects a forged token', () => {
    const token = jwt.sign(
      {},
      'wrong-secret',
      {
        subject: 'test-user',
        issuer: 'krikbuzz-live',
        audience: 'krikbuzz-api',
      }
    )

    expect(
      () => verifyToken(token)
    ).toThrow()
  })

  it('rejects an expired token', () => {
    const token = jwt.sign(
      {},
      env.JWT_SECRET,
      {
        subject: 'test-user',
        expiresIn: -1,
        issuer: 'krikbuzz-live',
        audience: 'krikbuzz-api',
      }
    )

    expect(
      () => verifyToken(token)
    ).toThrow()
  })
})

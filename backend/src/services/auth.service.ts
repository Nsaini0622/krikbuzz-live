
import { Prisma, Role } from '@prisma/client'

import { prisma } from '../config/database'

import {
  hashPassword,
  comparePassword,
} from '../utils/password'

import { generateToken } from '../utils/jwt'
import { ApiError } from '../utils/api-error'

import type {
  SignupInput,
  LoginInput,
} from '../validators/auth.validator'

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
} satisfies Prisma.UserSelect

type PublicUserRecord =
  Prisma.UserGetPayload<{
    select: typeof publicUserSelect
  }>

export function serializeUser(
  user: PublicUserRecord
) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,

    role:
      user.role === Role.ADMIN
        ? 'admin' as const
        : 'fan' as const,

    createdAt: user.createdAt,
  }
}

export async function signup(
  input: SignupInput
) {
  const passwordHash = await hashPassword(
    input.password
  )

  try {
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
        role: Role.FAN,
      },
      select: publicUserSelect,
    })

    return {
      token: generateToken(user.id),
      user: serializeUser(user),
    }
  } catch (error) {
    if (
      error instanceof
        Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ApiError(
        409,
        'An account with this email already exists'
      )
    }

    throw error
  }
}

// Valid bcrypt hash used for timing consistency
// when the requested account does not exist.
const dummyHashPromise = hashPassword(
  'krikbuzz-invalid-account-placeholder'
)

export async function login(
  input: LoginInput
) {
  const user = await prisma.user.findUnique({
    where: {
      email: input.email,
    },
  })

  const passwordHash =
    user?.passwordHash ??
    await dummyHashPromise

  const validPassword = await comparePassword(
    input.password,
    passwordHash
  )

  if (!user || !validPassword) {
    throw new ApiError(
      401,
      'Invalid email or password'
    )
  }

  return {
    token: generateToken(user.id),
    user: serializeUser(user),
  }
}

export async function getCurrentUser(
  userId: string
) {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: publicUserSelect,
  })

  if (!user) {
    throw new ApiError(
      401,
      'User account no longer exists'
    )
  }

  return serializeUser(user)
}


import { Role } from '@prisma/client'

import { prisma } from '../src/config/database'
import { env } from '../src/config/env'

import {
  hashPassword,
} from '../src/utils/password'

async function seed() {
  const email = env.ADMIN_EMAIL
    ?.trim()
    .toLowerCase()

  const password = env.ADMIN_PASSWORD

  if (!email || !password) {
    throw new Error(
      'ADMIN_EMAIL and ADMIN_PASSWORD are required'
    )
  }

  if (
    password.length < 12 ||
    Buffer.byteLength(password, 'utf8') > 72 ||
    password.startsWith('YOUR_') ||
    password.startsWith('replace_')
  ) {
    throw new Error(
      'Configure a secure admin password of 12–72 bytes'
    )
  }

  const existingUser =
    await prisma.user.findUnique({
      where: {
        email,
      },
    })

  if (existingUser) {
    if (existingUser.role !== Role.ADMIN) {
      throw new Error(
        'Admin email belongs to an existing fan account'
      )
    }

    console.log('Admin account already exists')
    return
  }

  const passwordHash = await hashPassword(
    password
  )

  const admin = await prisma.user.create({
    data: {
      name: env.ADMIN_NAME,
      email,
      passwordHash,
      role: Role.ADMIN,
    },

    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  })

  console.log('Admin account created:', admin)
}

seed()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

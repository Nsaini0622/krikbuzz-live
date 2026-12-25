
import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
} from 'vitest'


import request from 'supertest'
import { Role } from '@prisma/client'

import {
  seedDemoMatch,
} from "../src/services/match.service";

import app from '../src/app'
import { prisma } from '../src/config/database'

import {
  hashPassword,
} from '../src/utils/password'

import {
  generateToken,
} from '../src/utils/jwt'

const fanInput = {
  name: 'Test Fan',
  email: 'phase2-fan@example.test',
  password: 'Cricket@12345',
}

const adminEmail =
  'phase2-admin@example.test'

const adminPassword =
  'AdminTest@123456'

let fanToken: string
let adminToken: string
let fanId: string

describe('Authentication API', () => {
  beforeAll(async () => {
    await prisma.user.deleteMany({
      where: {
        email: {
          in: [
            fanInput.email,
            adminEmail,
            'phase2-invalid@example.test',
          ],
        },
      },
    })

    await prisma.match.upsert({
      where: {
        id: 'demo',
      },
      update: {},
      create: {
        id: 'demo',
        name: 'Test Demo Match',
        teamA: 'India',
        teamB: 'Australia',
      },
    })
    await seedDemoMatch();

    const admin = await prisma.user.create({
      data: {
        name: 'Test Admin',
        email: adminEmail,
        passwordHash:
          await hashPassword(adminPassword),
        role: Role.ADMIN,
      },
    })

    adminToken = generateToken(admin.id)

    const response = await request(app)
      .post('/api/auth/signup')
      .send(fanInput)

    expect(response.status).toBe(201)

    fanToken = response.body.token
    fanId = response.body.user.id
  })

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: {
        email: {
          in: [
            fanInput.email,
            adminEmail,
            'phase2-invalid@example.test',
          ],
        },
      },
    })

    await prisma.$disconnect()
  })

  it('creates a fan with a hashed password', async () => {
    const user = await prisma.user.findUnique({
      where: {
        id: fanId,
      },
    })

    expect(user).not.toBeNull()
    expect(user?.role).toBe(Role.FAN)

    expect(user?.passwordHash)
      .not.toBe(fanInput.password)
  })

  it('rejects duplicate signup', async () => {
    const response = await request(app)
      .post('/api/auth/signup')
      .send(fanInput)

    expect(response.status).toBe(409)
  })

  it('rejects invalid signup input', async () => {
    const response = await request(app)
      .post('/api/auth/signup')
      .send({
        name: 'A',
        email: 'invalid-email',
        password: '123',
      })

    expect(response.status).toBe(400)
  })

  it('prevents role escalation during signup', async () => {
    const response = await request(app)
      .post('/api/auth/signup')
      .send({
        ...fanInput,
        email: 'phase2-invalid@example.test',
        role: 'ADMIN',
      })

    expect(response.status).toBe(400)
  })

  it('logs in with valid credentials', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: fanInput.email,
        password: fanInput.password,
      })

    expect(response.status).toBe(200)
    expect(response.body.token).toBeTypeOf('string')
    expect(response.body.user.role).toBe('fan')

    expect(response.body.user)
      .not.toHaveProperty('passwordHash')
  })

  it('rejects incorrect credentials', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: fanInput.email,
        password: 'WrongPassword',
      })

    expect(response.status).toBe(401)
  })

  it('rejects unauthenticated requests', async () => {
    const response = await request(app)
      .get('/api/auth/me')

    expect(response.status).toBe(401)
  })

  it('rejects an invalid JWT', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set(
        'Authorization',
        'Bearer invalid-token'
      )

    expect(response.status).toBe(401)
  })

  it('returns authenticated user details', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set(
        'Authorization',
        `Bearer ${fanToken}`
      )

    expect(response.status).toBe(200)

    expect(response.body.user.email)
      .toBe(fanInput.email)
  })

  it('blocks unauthenticated simulator access', async () => {
    const response = await request(app)
      .post('/api/matches/demo/simulate')

    expect(response.status).toBe(401)
  })

  it('blocks fans from admin simulator access', async () => {
    const response = await request(app)
      .post('/api/matches/demo/simulate')
      .set(
        'Authorization',
        `Bearer ${fanToken}`
      )

    expect(response.status).toBe(403)
  })

  it('allows admin authentication', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: adminEmail,
        password: adminPassword,
      })

    expect(response.status).toBe(200)
    expect(response.body.user.role).toBe('admin')
  })

it("allows admin to simulate a delivery", async () => {
  const response = await request(app)
    .post("/api/matches/demo/simulate")
    .set(
      "Authorization",
      `Bearer ${adminToken}`
    );

  expect(response.status).toBe(200);
  expect(response.body.authorized).toBe(true);
  expect(response.body.ball.type).toBe("ball");
  expect(response.body.ball.seq).toBeGreaterThan(0);
});

  it('rejects tokens for deleted users', async () => {
    const token = generateToken(
      'non-existent-user'
    )

    const response = await request(app)
      .get('/api/auth/me')
      .set(
        'Authorization',
        `Bearer ${token}`
      )

    expect(response.status).toBe(401)
  })
})

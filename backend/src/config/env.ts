import dotenv from 'dotenv'
import { z } from 'zod'


const envSchema = z.object({

  // Phase 10 - Push Notifications
PUSH_ENABLED: z
  .enum(["true", "false"])
  .default("false")
  .transform(value => value === "true"),

VAPID_SUBJECT: z.string().optional(),

VAPID_PUBLIC_KEY: z.string().optional(),

  VAPID_PRIVATE_KEY: z.string().optional(),

  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),

  PORT: z.coerce.number().int().positive().default(5000),

  DATABASE_URL: z.string().min(1),

  CLIENT_URL: z.string().url(),

  JWT_SECRET: z.string().min(32),

  JWT_EXPIRES_IN: z
    .enum(['1h', '1d', '7d', '30d'])
    .default('7d'),

  MATCH_ID: z.literal('demo').default('demo'),

  BALL_INTERVAL_MS: z.coerce
    .number()
    .int()
    .min(100)
    .max(3000)
    .default(3000),

  // AI configuration

  AI_PROVIDER: z.string().default('groq'),

  AI_API_KEY: z.string().optional(),

  AI_MODEL: z.string().optional(),

  // Admin configuration

  ADMIN_NAME: z.string().default('Krikbuzz Admin'),

  ADMIN_EMAIL: z.string().email().optional(),

  ADMIN_PASSWORD: z.string().min(12).optional(),

  // Phase 9 - Redis configuration

  REDIS_URL: z
    .string()
    .default('redis://127.0.0.1:6379'),

  REDIS_ENABLED: z
    .enum(['true', 'false'])
    .default('false')
    .transform(value => value === 'true'),

  // Phase 9 - Backend instance configuration

  INSTANCE_ID: z
    .string()
    .default('local-backend'),

  REDIS_CHANNEL: z
    .string()
    .default('krikbuzz:events'),

  // Phase 9 - Distributed simulator

  SIMULATOR_ENABLED: z
    .enum(['true', 'false'])
    .default('true')
    .transform(value => value === 'true'),

  SIMULATOR_LOCK_TTL_MS: z.coerce
    .number()
    .int()
    .min(5000)
    .default(10000),

  // Phase 9 - Durable AI workers

  AI_WORKER_ENABLED: z
    .enum(['true', 'false'])
    .default('true')
    .transform(value => value === 'true'),

  AI_WORKER_CONCURRENCY: z.coerce
    .number()
    .int()
    .min(1)
    .max(10)
    .default(2),
})

const result = envSchema.safeParse(process.env)

if (!result.success) {
  console.error(
    'Invalid environment configuration:',
    result.error.flatten().fieldErrors
  )

  throw new Error('Environment validation failed')
}

export const env = result.data
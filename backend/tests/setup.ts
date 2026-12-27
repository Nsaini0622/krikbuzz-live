
import dotenv from 'dotenv'

dotenv.config({
  path: '.env.test',
  override: true,
})

process.env.NODE_ENV = 'test'

const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) {
  throw new Error('Test database URL is missing')
}

const parsed = new URL(databaseUrl)

if (
  parsed.hostname !== 'localhost' ||
  parsed.pathname !== '/krikbuzz_test'
) {
  throw new Error(
    'Refusing to run tests against a non-test database'
  )
}


# Testing

## Backend

npm test

npm run test:coverage

npm run test:contract

npm run test:scoring-live

npm run test:load

## Redis Integration

Set RUN_REDIS_TESTS=true before running the
Redis integration test suite.

Use the dedicated test database for integration
tests.

## Frontend

npm test

npm run test:coverage

npm run check:sw

npm run lint

npm run build

## Browser Tests

npm run test:e2e

npm run test:a11y

npm run test:responsive

## Lighthouse

npm run audit:lighthouse

## Last Recorded Baseline

Before Phase 11 changes:

- Backend: 203 passed, 5 Redis tests skipped
- Frontend: 20 unit tests passed, with a test
  discovery configuration issue
- PWA browser tests: 5 passed
- WebSocket clients: 50
- Expected ball deliveries: 500
- Actual ball deliveries: 500
- Reported average latency: 2.25 ms
- Reported maximum latency: 3.17 ms

These results were measured locally.

## Phase 11 Results

Update this section after running the final
verification commands.

Do not report unexecuted tests as passed.

# Krikbuzz Live - Predictions and Leaderboard

## Overview

Authenticated fans can predict the total runs
scored in an upcoming T20 over.

## Prediction Buckets

- 0-5 runs
- 6-10 runs
- 11+ runs

## Scoring

- Exact bucket: 10 points
- Adjacent bucket: 3 points
- Incorrect bucket: 0 points

## Prediction Lifecycle

PENDING -> LOCKED -> SCORED

Unresolved predictions are cancelled when
the innings ends before the over is completed.

## Prediction Eligibility

Predictions are accepted only before the
first delivery of an eligible upcoming over.

Wides and no-balls also close the window.

The database enforces one prediction per
user, match, cycle, innings and over.

## Transactional Settlement

Prediction submissions and simulator updates
use serializable database transactions.

Both operations update the match row to
coordinate concurrent writes.

Prediction locking, ball persistence and
settlement occur inside the simulator
transaction.

Only committed data is broadcast.

## API Endpoints

GET /api/matches/:id/predictions/window

POST /api/matches/:id/predictions

GET /api/matches/:id/predictions/me

GET /api/matches/:id/leaderboard

## Authentication

Prediction submission requires a valid
JWT and the FAN role.

## Leaderboard

Rankings are calculated from SCORED
predictions across demo cycles.

Ranking priority:

1. Total points
2. Exact predictions
3. Stable user ID ordering

The leaderboard returns the top 100 fans.

## Real-Time Updates

The WebSocket server emits a
leaderboard_updated event after an over
or innings completes.

Clients refresh authoritative leaderboard
data through the REST API.

Sequence-based refresh checks recover
updates after reconnection.

## Testing

- Bucket boundaries
- Exact and adjacent scoring
- Authentication and authorization
- Duplicate prevention
- Concurrent submission
- Prediction locking
- Wide delivery handling
- Transactional settlement
- Incomplete-over cancellation
- Prediction history
- Leaderboard ranking

## Limitations

The current implementation targets the
single-process demonstration simulator.

Historical prediction responses are limited
to the latest 100 predictions.

Large-scale leaderboard caching and
multi-instance event distribution are
planned for the Redis phase.
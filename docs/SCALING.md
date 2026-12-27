# Distributed Architecture and Scaling

## Overview

Krikbuzz Live supports multiple backend instances through Redis-based coordination and distributed event broadcasting. PostgreSQL remains the authoritative source of match state and ball sequences.

## Architecture

- Nginx distributes HTTP and WebSocket connections.
- Express instances maintain independent local WebSocket connection pools.
- Redis Pub/Sub distributes match, chat, leaderboard and AI events.
- Redis sliding-window rate limiting enforces shared request limits.
- Redis leader leases coordinate automatic simulation.
- PostgreSQL advisory locking provides additional simulator coordination.
- BullMQ provides persistent AI background jobs.
- PostgreSQL replay supports recovery after WebSocket disconnection.

## Reliability

The system uses increasing ball sequence numbers to detect missing or duplicate deliveries. Clients reconnect using their last received sequence number and replay missed deliveries from PostgreSQL.

AI commentary is generated asynchronously. Template commentary remains available while AI jobs are pending or the AI provider is unavailable.

Periodic reconciliation attempts to recover recent AI jobs that were not enqueued after database persistence.

## Running Multiple Instances

From the project root:

```bash
docker compose -f docker-compose.yml -f docker-compose.scale.yml up -d --build
```

The Nginx gateway is available on port 5000. Individual backend instances are available on ports 5001 and 5002 for local testing.

## Load Testing

From the backend directory:

```bash
npm run test:load
```

The default test connects 50 WebSocket clients across two backend instances and verifies ten common ball sequences, resulting in a target of 500 deliveries.

The benchmark measures client arrival-time spread. It does not establish complete end-to-end publication latency or production capacity.

## Current Limitations

Redis Pub/Sub is not a durable event log. Database replay and periodic reconciliation provide recovery mechanisms.

The local deployment uses a single Redis instance and a single PostgreSQL instance. These remain infrastructure failure points.

AI job processing uses at-least-once delivery semantics and idempotent database updates. Recent job reconciliation is bounded rather than a complete transactional outbox.

## Future Production Scaling

For substantially larger audiences, deploy multiple gateway instances, highly available Redis, dedicated AI workers, database connection pooling, read replicas where appropriate, centralized monitoring and geographically distributed delivery infrastructure.

Production capacity must be established through measured load tests rather than assumed from the architecture.
# Real-Time WebSocket Architecture

## Overview

Krikbuzz Live uses native WebSockets to deliver real-time cricket events. Every generated delivery is persisted in PostgreSQL before being broadcast to connected clients.

## WebSocket Endpoint

`/ws?matchId=demo&since=0`

The since parameter represents the last contiguous ball sequence received by the client.

## Message Types

- connected
- replay_start
- ball
- replay_complete
- resync_required
- error

## Persistent Replay

Missed deliveries are retrieved from PostgreSQL in ascending sequence order using bounded batches of 250 records.

## Race Condition Prevention

Clients subscribe to the match room before querying persistent history. New deliveries generated during replay are buffered. Once historical replay is complete, buffered events are delivered in sequence before the connection switches to live mode.

## Duplicate Prevention

Both the server and client track the latest delivered or accepted sequence. Previously processed sequences are ignored.

## Gap Detection

Unexpected sequence gaps trigger reconnection and recovery using the last contiguous sequence.

## Heartbeat

The server sends WebSocket ping frames every 30 seconds. Connections that fail to respond are terminated.

## Reconnection

The React client uses exponential backoff with random jitter, starting at one second and capped at 30 seconds.

## Backpressure

Connections with excessive buffered output or excessive pending replay events are terminated to protect server resources.

## Performance Testing

The integration suite includes a benchmark with 50 concurrent WebSocket clients and 10 generated deliveries, for a total of 500 expected messages.

The benchmark records average, p95 and maximum broadcast-to-receive latency.

Acceptance criteria:

- All 500 deliveries received.
- Correct sequence ordering.
- No duplicate deliveries.
- Maximum measured delivery latency of 1000 milliseconds.

Actual benchmark results must be recorded after running the tests.

## Current Limitations

The current WebSocket architecture operates within a single Node.js process. Redis-based cross-instance event distribution is planned for a later phase.

The local benchmark does not establish production network performance or capacity for 100,000 concurrent users.

The frontend retains a bounded recent ball feed and uses a REST snapshot to initialize the scoreboard after a full page refresh.
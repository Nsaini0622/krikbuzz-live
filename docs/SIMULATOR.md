# Cricket Simulator

## Overview

Krikbuzz Live includes a persistent, continuously running T20 cricket simulator. The demo match features illustrative India and Australia playing elevens and generates deliveries approximately every 2.5 seconds under normal operating conditions.

## Cricket Rules

- Two innings with a maximum of 20 overs each.
- Six legal deliveries per over.
- Maximum ten wickets per innings.
- Wides and no-balls contribute extras without increasing the legal delivery count.
- No-balls activate a free hit.
- Strike rotates after odd completed runs and at the end of an over.
- Five bowlers rotate with a maximum of four overs each.
- The second innings target is the first innings total plus one run.

## Persistence and Concurrency

Each delivery is stored in PostgreSQL together with updated match and innings state using a serializable database transaction.

A process-level queue serializes automatic and manually triggered deliveries. Retryable database conflicts are retried.

Ball sequence numbers increase across innings, match cycles and server restarts.

WebSocket events are published after successful database commits.

## Match Lifecycle

After the first innings completes, the next delivery starts the second innings. Once the second innings completes, the simulator records the result and begins a new match cycle.

## API Endpoints

- GET /api/matches
- GET /api/matches/demo
- GET /api/matches/demo/balls?since=0
- GET /api/matches/demo/recent-balls
- POST /api/matches/demo/simulate (admin only)

## Current Limitations

The simulator implements a simplified T20 rule set. DRS, DLS, run-outs, penalty runs and Super Overs are outside the current scope.

Commentary is generated using deterministic templates. LLM-generated commentary will be implemented separately.

Full WebSocket replay, multi-instance event distribution and load testing are planned for later phases.

## Testing

Unit tests cover scoring, extras, wickets, free hits, strike rotation, bowling limits, run rates and innings completion.

Database integration tests cover persistence, sequence ordering, innings transitions, match looping and concurrent delivery generation.
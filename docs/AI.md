# AI Commentary and Ask the Match

## Overview

Krikbuzz Live integrates Groq-powered AI features into the real-time cricket match centre. The system provides asynchronous commentary selection, database-grounded match questions and innings highlights.

## AI Commentary

Each simulated ball is persisted with deterministic fallback commentary before being broadcast to connected clients.

A bounded background queue processes AI commentary independently of the ball simulator. The language model selects from commentary options constructed using verified ball data.

Successful commentary updates are persisted and delivered through a separate `commentary_updated` WebSocket event.

The ball sequence is not modified by commentary updates.

## Ask the Match

The question-answering service constructs a consistent match context from PostgreSQL using Prisma.

Available context includes current scores, wickets, overs, run rates, targets, player runs, boundaries and recent deliveries.

The AI selects relevant verified fact IDs. The server validates these IDs and assembles the final answer from database facts.

Unsupported questions return an insufficient-data response.

## Innings Summaries

Completed innings receive three verified highlights covering the final score, top scorer and boundary statistics.

The AI may reorder the highlights but cannot introduce new statistics.

Summaries are persisted and broadcast through an `innings_summary` WebSocket event.

## Reliability

- Non-blocking background commentary processing.
- Bounded AI concurrency and pending queue.
- Deterministic fallback commentary.
- Database-based fallback answers.
- AI request timeouts.
- Input validation and question rate limiting.
- No arbitrary model-generated statistics.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/matches/:id/ask | Ask a match-related question |
| GET | /api/matches/:id/summaries | Retrieve innings summaries |

## Limitations

The AI queue and API rate limiter are process-local. Pending jobs are not durable across server restarts. The question-answering system supports a limited set of verified match facts. AI may select an irrelevant fact even when its value is correct.

Future improvements include Redis-backed durable jobs, distributed rate limiting, broader scorecard context and improved semantic validation.
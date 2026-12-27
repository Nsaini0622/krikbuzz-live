
# Krikbuzz Live API Contract

## Base URL

Local API: http://localhost:5000/api

WebSocket: ws://localhost:5000/ws

Production traffic must use HTTPS and WSS.

## Authentication

Protected endpoints require:

Authorization: Bearer <JWT>

Roles:

- fan
- admin

## HTTP Status Codes

- 200: Successful request
- 201: Resource created
- 400: Invalid request
- 401: Authentication required
- 403: Insufficient permissions
- 404: Resource not found
- 409: Conflict
- 413: Request body too large
- 422: Rejected content
- 429: Rate limit exceeded
- 500: Internal server error
- 503: Service temporarily unavailable

## Match Endpoints

GET /api/matches

GET /api/matches/:id

GET /api/matches/:id/balls?since=<seq>

GET /api/matches/:id/recent-balls

GET /api/matches/:id/scorecard

## Authentication Endpoints

POST /api/auth/signup

POST /api/auth/login

## Predictions

GET /api/matches/:id/predictions/window

GET /api/matches/:id/predictions/me

POST /api/matches/:id/predictions

GET /api/matches/:id/leaderboard

## Fan Chat

GET /api/matches/:id/chat

POST /api/matches/:id/chat

## AI

POST /api/matches/:id/ask

GET /api/matches/:id/summaries

## Simulator

POST /api/matches/:id/simulate

Admin authentication required.

## Push Notifications

GET /api/push/public-key

POST /api/push/subscribe

POST /api/push/unsubscribe

## WebSocket

/ws?matchId=demo&since=<seq>

Clients reconnect using the last received sequence.

Missed deliveries are replayed before live events.

Sequence numbers increase across match cycles.

## Contract Verification

Run:

npm run test:contract

The script verifies public response structures,
replay ordering, protected endpoints and errors.

# Real-Time Fan Chat

## Overview

Krikbuzz Live provides a real-time fan chat experience alongside the live cricket scoreboard, predictions and leaderboard.

## Features

- JWT-authenticated message submission
- PostgreSQL message persistence
- Native WebSocket broadcasting
- Paginated chat history
- Five message attempts per user per ten seconds
- AI-powered content moderation
- HTTP 422 responses for rejected messages
- Reconnection and recent message recovery
- Duplicate message prevention
- Responsive dark and light theme interface

## REST API

### Send a message

POST `/api/matches/:id/chat`

Authentication: Bearer JWT

Request:

```json
{
  "text": "What a brilliant six!"
}
```

Successful response: HTTP 201.

### Retrieve chat history

GET `/api/matches/:id/chat`

Optional query parameters:

- `limit`: Number of messages, maximum 100.
- `before`: UUID cursor for older messages.

## WebSocket Events

Approved messages are broadcast using the `chat_message` event after database persistence.

Chat events do not modify the ball sequence cursor.

## Moderation

The backend sends message text to the configured Groq model for content classification. Rejected messages are not persisted or broadcast.

If the moderation provider is unavailable, the server fails closed and returns HTTP 503.

## Security

Message authors are determined from the authenticated JWT identity. Client-supplied author fields are rejected. Messages are limited to 300 characters and rendered as escaped React text.

Only public user IDs and display names are included in chat responses.

## Testing

Unit and integration tests cover authentication, input validation, rate limiting, persistence, mocked AI moderation, WebSocket delivery and history recovery.

## Current Limitations

The rate limiter is process-local. Redis-based distributed rate limiting and multi-instance broadcasting are planned for Phase 9.

The frontend retains a bounded message history and automatically recovers up to 500 recent messages. Older messages remain available through the paginated REST API.

AI moderation is probabilistic and cannot guarantee detection of every abusive message.
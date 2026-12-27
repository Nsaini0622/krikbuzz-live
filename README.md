
# Krikbuzz Live

A real-time cricket match centre built with
React, TypeScript, Express, PostgreSQL and
native WebSockets.

## Overview

Krikbuzz Live is designed to deliver live
cricket scores, ball-by-ball updates,
predictions, fan chat and AI-powered
match insights.

The application will use a continuously
running simulated cricket match with
the ID `demo`.

## Technology Stack

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- Zustand
- Lucide React

### Backend

- Node.js
- Express
- TypeScript
- Native WebSockets
- Prisma ORM
- PostgreSQL

### Infrastructure

- Docker
- GitHub

### Testing

- Vitest
- Supertest

## Prerequisites

- Node.js 22.12+
- npm
- Git
- Docker Desktop

## Local Development

### 1. Start PostgreSQL

Run from the project root:

    docker compose up -d

### 2. Setup Backend

    cd backend
    npm install
    copy .env.example .env

Generate a secure JWT secret and update
the backend environment file.

    npx prisma migrate dev
    npx prisma generate
    npm run dev

### 3. Setup Frontend

Open another terminal:

    cd frontend
    npm install
    copy .env.example .env
    npm run dev

## Local URLs

- Frontend: http://localhost:5173
- Backend: http://localhost:5000
- Health: http://localhost:5000/api/health
- Matches: http://localhost:5000/api/matches
- WebSocket: ws://localhost:5000/ws?matchId=demo&since=0

## Testing

From the backend directory:

    npm test
    npm run build

From the frontend directory:

    npm run build
    npm run lint

## Development Status

- [x] Complete database schema
- [x] Authentication and roles
- [x] Signup and login UI
- [x] Admin authorization
- [x] Authentication security tests
- [ ] Cricket ball simulator
- [ ] Persistent ball events and replay
- [ ] Predictions and leaderboard
- [ ] Fan chat and moderation
- [ ] AI commentary and Q&A

## Disclaimer

All cricket match data in this application
is simulated for demonstration purposes.

This project is not affiliated with Cricbuzz.


## Phase 3 — Cricket Simulator

Implemented:

- Persistent T20 cricket scoring engine
- India and Australia playing XI
- Automatic delivery generation
- Legal and illegal deliveries
- Wickets and free hits
- Strike and bowling rotation
- Innings transitions and target calculation
- Continuous demo match cycles
- Atomic PostgreSQL transactions
- Persistent ball sequence numbers
- Admin-only manual simulation
- Live React scoreboard
- Ball-by-ball commentary feed
- Unit and integration test coverage


### Phase 4 — Real-Time WebSockets

- Persistent missed-ball replay
- Ordered replay before live delivery
- Sequence gap detection
- Duplicate prevention
- Heartbeat monitoring
- Exponential reconnect backoff
- Slow-client backpressure protection
- Live connection status UI
- 50-client integration benchmark
- Broadcast latency measurement
- Automated sequence validation tests

## Phase 5 - Professional Match Centre

- Responsive mobile-first cricket dashboard
- Detailed live scoreboard
- Persistent batting and bowling statistics
- Innings selection
- Recent overs visualization
- Ball-by-ball commentary and filters
- Dark and light themes
- Responsive navigation
- Loading and error states
- Accessibility support
- Scorecard API and automated tests


## Phase 6 - Predictions and Leaderboard

- Authenticated next-over predictions
- Three prediction buckets
- Prediction window validation
- First-delivery locking
- Database-level duplicate prevention
- Transactional automatic settlement
- Exact and adjacent bucket scoring
- Incomplete-over cancellation
- Persistent prediction history
- Live leaderboard
- WebSocket leaderboard notifications
- Responsive prediction interface
- Automated unit and integration tests


### Real-Time Fan Chat

- Authenticated fan messaging
- Persistent PostgreSQL chat history
- Native WebSocket message broadcasting
- AI-powered content moderation
- Sliding-window rate limiting
- Reconnect recovery and message deduplication
- Responsive and accessible chat interface


### AI Features

- Asynchronous AI commentary selection
- Deterministic fallback commentary
- Database-grounded Ask the Match assistant
- Validated AI fact selection
- Real-time commentary WebSocket updates
- Three-highlight innings summaries
- AI request timeouts and rate limiting
- Responsive AI assistant interface


### Distributed Scaling

- Multi-instance Express backend
- Redis Pub/Sub WebSocket broadcasting
- Distributed sliding-window rate limiting
- Redis simulator leader election
- PostgreSQL simulator coordination
- BullMQ persistent AI job queues
- Automatic WebSocket reconnect and replay
- Nginx load balancing
- Configurable WebSocket load testing

See [Scaling Documentation](docs/SCALING.md).


### PWA and Bonus Features

- Installable Progressive Web App
- Custom Workbox service worker
- Offline scorecard with saved timestamp
- Application update notifications
- Background wicket push notifications
- VAPID-secured Web Push delivery
- BullMQ notification processing
- Voice-based Ask the Match
- English and Hindi speech input options
- Text-to-speech match answers
- Playwright browser testing

See [PWA Documentation](docs/PWA.md).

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

- [x] Frontend foundation
- [x] Backend foundation
- [x] PostgreSQL and Prisma setup
- [x] Health API
- [x] Initial demo match
- [x] WebSocket connection foundation
- [x] Initial automated tests
- [ ] Authentication and roles
- [ ] Cricket ball simulator
- [ ] Persistent ball events and replay
- [ ] Predictions and leaderboard
- [ ] Fan chat and moderation
- [ ] AI commentary and Q&A
- [ ] Redis scaling
- [ ] Production deployment

## Disclaimer

All cricket match data in this application
is simulated for demonstration purposes.

This project is not affiliated with Cricbuzz.

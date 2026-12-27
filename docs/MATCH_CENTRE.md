# Krikbuzz Live - Match Centre

## Overview

The match centre provides a responsive cricket
view powered by a persistent T20 match simulator.

## Features

- Real-time scoreboard
- Current batting statistics
- Detailed batting and bowling scorecards
- Innings selection
- Recent overs
- Ball-by-ball commentary
- Commentary filters
- Dark and light themes
- Responsive navigation
- Loading skeletons
- Error and offline states
- Keyboard accessibility

## Scorecard API

GET /api/matches/demo/scorecard

GET /api/matches/demo/scorecard?cycle=1

The API aggregates persisted delivery records
into batting, bowling and over statistics.

A repeatable-read database transaction ensures
a consistent scorecard snapshot.

## Real-Time Architecture

The WebSocket connection provides live deliveries
and sequence-based replay.

The detailed scorecard refreshes independently
without overlapping API requests.

## Responsive Design

- Mobile: single-column layout
- Tablet: expanded single-column layout
- Desktop: two-column layout

## Theme

The application supports dark and light themes.
Theme preference is persisted in localStorage.

## Accessibility

Semantic tables, keyboard navigation, focus
indicators, accessible labels and reduced-motion
support are included.

## Limitations

The application displays simulated cricket scores.

The current scorecard implementation is designed
for the demo T20 match and its simplified rules.

The commentary feed displays the recent deliveries
retained by the frontend store.

Historical cycles are available through the
scorecard API.

## Testing

Backend statistics and persistence tests are
included in tests/scorecard.test.ts.

Responsive, accessibility and reconnect behavior
must be verified in the browser.
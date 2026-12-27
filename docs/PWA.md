# Progressive Web App and Bonus Features

## Overview

Krikbuzz Live provides an installable Progressive Web App with offline scorecard access, background wicket notifications and voice-based match questions.

## Progressive Web App

The application uses Vite PWA and a custom Workbox service worker. The application manifest defines the name, icons, theme and standalone display mode.

Static application assets are precached to support offline navigation after an initial successful visit.

## Offline Scorecard

Public match snapshots and scorecard responses are cached. A separate localStorage snapshot preserves previously received match data.

Offline scores are clearly identified as saved data rather than live scores. Authentication requests, private data and state-changing API requests are not cached.

## Wicket Notifications

Browser subscriptions are persisted in PostgreSQL. VAPID authentication is used to send Web Push notifications.

BullMQ processes wicket notification jobs independently of the scoring and AI commentary pipelines. Sequence-specific notification tags and unique job IDs reduce duplicate notifications.

Expired subscriptions are removed when the push provider returns HTTP 404 or 410.

## Voice Assistant

The Web Speech API converts spoken questions into editable text. Questions are submitted to the existing grounded match assistant.

Speech synthesis allows users to listen to answers. Text input remains available when voice recognition is unsupported.

## Security and Privacy

- Notification and microphone permissions are requested through user actions.
- VAPID private keys remain on the backend.
- Push subscription endpoints are restricted to approved HTTPS push providers.
- Private authentication data is not stored in service worker caches.
- Voice recognition may use browser-provided external speech processing.

## Local Testing

Build the frontend using npm run build and start the production preview using npm run preview.

The preview is available at http://localhost:4173.

The backend or Nginx gateway must be available on port 5000.

## Limitations

Offline scorecards represent previously saved match data and cannot provide new live scores without connectivity.

Push delivery is dependent on browser permissions, operating system settings and external push services. Exactly-once notification delivery is not guaranteed.

Voice recognition support varies between browsers and may require internet connectivity.

Production deployment requires HTTPS, except for trusted localhost development contexts.
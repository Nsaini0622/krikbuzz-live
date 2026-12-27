/// <reference lib="webworker" />

import { clientsClaim } from "workbox-core";

import {
  cleanupOutdatedCaches,
  precacheAndRoute,
  createHandlerBoundToURL,
} from "workbox-precaching";

import {
  registerRoute,
  NavigationRoute,
} from "workbox-routing";

import {
  NetworkFirst,
} from "workbox-strategies";

import {
  ExpirationPlugin,
} from "workbox-expiration";

import {
  CacheableResponsePlugin,
} from "workbox-cacheable-response";

declare const self:
  ServiceWorkerGlobalScope & {
    __WB_MANIFEST: Array<
      string | {
        url: string;
        revision?: string | null;
      }
    >;
  };

precacheAndRoute(self.__WB_MANIFEST);

cleanupOutdatedCaches();

clientsClaim();

// SPA navigation fallback
registerRoute(
  new NavigationRoute(
    createHandlerBoundToURL("/index.html"),
    {
      denylist: [
        /^\/api\//,
        /^\/ws/,
      ],
    }
  )
);

// Cache only public score-related GET requests.
registerRoute(
  ({ url, request }) =>
    url.origin === self.location.origin &&
    request.method === "GET" &&
    (
      url.pathname === "/api/matches" ||
      url.pathname === "/api/matches/demo" ||
      url.pathname ===
        "/api/matches/demo/scorecard" ||
      url.pathname ===
        "/api/matches/demo/recent-balls"
    ),

  new NetworkFirst({
    cacheName: "krikbuzz-public-scores-v1",

    networkTimeoutSeconds: 4,

    plugins: [
      new CacheableResponsePlugin({
        statuses: [200],
      }),

      new ExpirationPlugin({
        maxEntries: 20,
        maxAgeSeconds: 7 * 24 * 60 * 60,
      }),
    ],
  }),

  "GET"
);

// Apply a new service worker when user confirms.
self.addEventListener("message", event => {
  if (
    event.data?.type === "SKIP_WAITING"
  ) {
    void self.skipWaiting();
  }
});

interface PushPayload {
  title?: string;
  body?: string;
  tag?: string;
  url?: string;
}

self.addEventListener("push", event => {
  let payload: PushPayload;

  try {
    payload = event.data?.json() ?? {};
  } catch {
    payload = {
      body: event.data?.text(),
    };
  }

  event.waitUntil(
    self.registration.showNotification(
      payload.title || "Krikbuzz Live",
      {
        body:
          payload.body ||
          "New match update available.",

        icon: "/icons/icon-192.png",
        badge: "/icons/icon-192.png",

        tag:
          payload.tag ||
          "krikbuzz-match-update",

        data: {
          url: payload.url || "/",
        },
      }
    )
  );
});

self.addEventListener(
  "notificationclick",
  event => {
    event.notification.close();

    event.waitUntil(
      (async () => {
        const target = new URL(
          event.notification.data?.url || "/",
          self.location.origin
        );

        if (
          target.origin !==
          self.location.origin
        ) {
          return;
        }

        const windows =
          await self.clients.matchAll({
            type: "window",
            includeUncontrolled: true,
          });

        for (const client of windows) {
          if (
            new URL(client.url).origin ===
            target.origin
          ) {
            await client.navigate(target.href);
            await client.focus();
            return;
          }
        }

        await self.clients.openWindow(
          target.href
        );
      })()
    );
  }
);
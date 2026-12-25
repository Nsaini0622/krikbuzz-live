import {
  useEffect,
  useState,
} from "react";

import {
  useMatchStore,
} from "../stores/match.store";

import type {
  BallEvent,
} from "../types/match";

export function useLiveMatch() {
  const [connected, setConnected] =
    useState(false);

  useEffect(() => {
    let socket: WebSocket | null = null;

    let retryTimer:
      ReturnType<typeof setTimeout> | null =
        null;

    let stopped = false;
    let delay = 1000;

    function connect() {
      if (stopped) return;

      const base =
        import.meta.env.VITE_WS_URL || "/ws";

      const url = new URL(
        base,
        window.location.origin
      );

      if (url.protocol === "http:") {
        url.protocol = "ws:";
      }

      if (url.protocol === "https:") {
        url.protocol = "wss:";
      }

      url.searchParams.set("matchId", "demo");

      url.searchParams.set(
        "since",
        String(
          useMatchStore.getState().match?.lastSeq ?? 0
        )
      );

      socket = new WebSocket(url.toString());

      socket.onopen = () => {
        if (stopped) return;

        setConnected(true);
        delay = 1000;

        // Refresh snapshot on connection/reconnection.
        void useMatchStore.getState().loadMatch();
      };

      socket.onmessage = (event) => {
        if (stopped) return;

        try {
          const data = JSON.parse(event.data);

          if (
            data.type === "ball" &&
            Number.isSafeInteger(data.seq)
          ) {
            useMatchStore
              .getState()
              .receiveBall(data as BallEvent);
          }
        } catch {
          console.warn(
            "Invalid WebSocket message"
          );
        }
      };

      socket.onclose = () => {
        if (stopped) return;

        setConnected(false);

        retryTimer = setTimeout(
          connect,
          delay
        );

        delay = Math.min(
          delay * 2,
          10000
        );
      };

      socket.onerror = () => {
        socket?.close();
      };
    }

    void useMatchStore.getState().loadMatch();

    connect();

    return () => {
      stopped = true;

      if (retryTimer) {
        clearTimeout(retryTimer);
      }

      socket?.close();
    };
  }, []);

  return { connected };
}
import { useEffect } from "react";

import { useMatchStore } from "../stores/match.store";

import type { WebSocketMessage } from "../types/match";

const BASE_DELAY = 1000;
const MAX_DELAY = 30000;

const CONNECTION_TIMEOUT = 10000;
const MESSAGE_TIMEOUT = 45000;

function createWebSocketUrl(
  matchId: string,
  since: number
): string {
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

  url.searchParams.set("matchId", matchId);
  url.searchParams.set("since", String(since));

  return url.toString();
}

export function useLiveMatch(
  matchId = "demo"
) {
  const status = useMatchStore(
    (state) => state.connectionStatus
  );

  useEffect(() => {
    let socket: WebSocket | null = null;

    let retryTimer:
      | ReturnType<typeof setTimeout>
      | null = null;

    let connectionTimer:
      | ReturnType<typeof setTimeout>
      | null = null;

    let watchdog:
      | ReturnType<typeof setInterval>
      | null = null;

    let stopped = false;
    let bootstrapping = false;
    let attempts = 0;

    let lastMessageAt = Date.now();

    const store = () =>
      useMatchStore.getState();

    function clearConnectionTimer() {
      if (connectionTimer) {
        clearTimeout(connectionTimer);
        connectionTimer = null;
      }
    }

    function clearRetryTimer() {
      if (retryTimer) {
        clearTimeout(retryTimer);
        retryTimer = null;
      }
    }

    function scheduleReconnect() {
      if (stopped || retryTimer) {
        return;
      }

      if (!navigator.onLine) {
        store().setConnectionStatus(
          "offline"
        );

        return;
      }

      store().setConnectionStatus(
        "reconnecting"
      );

      const exponentialDelay = Math.min(
        MAX_DELAY,
        BASE_DELAY *
          2 ** Math.min(attempts, 10)
      );

      const jitter =
        Math.random() *
        exponentialDelay *
        0.25;

      const delay = Math.min(
        MAX_DELAY,
        exponentialDelay + jitter
      );

      attempts += 1;

      retryTimer = setTimeout(() => {
        retryTimer = null;
        void connect();
      }, delay);
    }

    async function connect() {
      if (
        stopped ||
        bootstrapping ||
        !navigator.onLine
      ) {
        return;
      }

      if (
        socket &&
        (
          socket.readyState === WebSocket.OPEN ||
          socket.readyState === WebSocket.CONNECTING
        )
      ) {
        return;
      }

      if (!store().initialized) {
        bootstrapping = true;

        try {
          await store().loadMatch(matchId);
        } catch {
          scheduleReconnect();
          return;
        } finally {
          bootstrapping = false;
        }
      }

      if (
        stopped ||
        !navigator.onLine
      ) {
        return;
      }

      store().setConnectionStatus(
        attempts === 0
          ? "connecting"
          : "reconnecting"
      );

      const since =
        store().lastReceivedSeq;

      const url = createWebSocketUrl(
        matchId,
        since
      );

      let ws: WebSocket;

      try {
        ws = new WebSocket(url);
      } catch {
        scheduleReconnect();
        return;
      }

      socket = ws;

      connectionTimer = setTimeout(
        () => {
          if (
            ws.readyState ===
            WebSocket.CONNECTING
          ) {
            ws.close();
          }
        },
        CONNECTION_TIMEOUT
      );

      ws.onopen = () => {
        if (
          stopped ||
          socket !== ws
        ) {
          ws.close();
          return;
        }

        clearConnectionTimer();

        lastMessageAt = Date.now();

        store().setConnectionStatus(
          "replaying"
        );
      };

      ws.onmessage = (event) => {
        if (
          stopped ||
          socket !== ws
        ) {
          return;
        }

        lastMessageAt = Date.now();

        let message: WebSocketMessage;

        try {
          const parsed = JSON.parse(
            event.data
          );

          if (
            !parsed ||
            typeof parsed !== "object" ||
            typeof parsed.type !== "string"
          ) {
            throw new Error(
              "Invalid WebSocket message"
            );
          }

          message = parsed;
        } catch {
          ws.close(
            4001,
            "Invalid message"
          );

          return;
        }

        switch (message.type) {
          // Connection and replay events
          case "connected":
          case "replay_start": {
            store().setConnectionStatus(
              "replaying"
            );

            break;
          }

          // Phase 3 & 4 - Live ball updates
          case "ball": {
            if (
              message.matchId !== matchId
            ) {
              ws.close(
                4001,
                "Wrong match"
              );

              return;
            }

            const accepted =
              store().receiveBall(message);

            if (!accepted) {
              console.warn(
                "[WS] Sequence gap",
                {
                  expected:
                    store().lastReceivedSeq + 1,

                  received: message.seq,
                }
              );

              ws.close(
                4001,
                "Sequence gap"
              );
            }

            break;
          }

          // Phase 6 - Real-time leaderboard
          case "leaderboard_updated": {
            if (
              message.matchId === matchId
            ) {
              window.dispatchEvent(
                new CustomEvent(
                  "krikbuzz:leaderboard-updated",
                  {
                    detail: message,
                  }
                )
              );
            }

            break;
          }

          // Phase 7 - Real-time fan chat
          case "chat_message": {
            if (
              message.matchId === matchId &&
              message.message &&
              message.message.matchId === matchId
            ) {
              window.dispatchEvent(
                new CustomEvent(
                  "krikbuzz:chat-message",
                  {
                    detail: message.message,
                  }
                )
              );
            }

            break;
          }

          // Phase 8 - AI commentary update
          case "commentary_updated": {
            if (
              message.matchId === matchId
            ) {
              store().updateCommentary(
                message
              );
            }

            break;
          }

          // Phase 8 - Innings summary
          case "innings_summary": {
            if (
              message.matchId === matchId &&
              message.summary &&
              message.summary.matchId === matchId
            ) {
              window.dispatchEvent(
                new CustomEvent(
                  "krikbuzz:innings-summary",
                  {
                    detail: message.summary,
                  }
                )
              );
            }

            break;
          }

          // Replay completed
          case "replay_complete": {
            if (
              message.lastSeq !==
              store().lastReceivedSeq
            ) {
              ws.close(
                4001,
                "Replay mismatch"
              );

              return;
            }

            attempts = 0;

            store().setConnectionStatus(
              "live"
            );

            // Refresh full scoreboard after replay
            void store()
              .refreshSnapshot(matchId)
              .catch(console.error);

            break;
          }

          // Server requests resynchronization
          case "resync_required": {
            if (message.reset) {
              store().reset();
            }

            ws.close(
              4001,
              "Resync required"
            );

            break;
          }

          // Server error
          case "error": {
            console.error(
              "[WS]",
              message.message
            );

            ws.close(
              4001,
              "Server error"
            );

            break;
          }

          default: {
            console.warn(
              "[WS] Unknown event",
              message
            );

            break;
          }
        }
      };

      ws.onerror = () => {
        if (
          ws.readyState !==
          WebSocket.CLOSED
        ) {
          ws.close();
        }
      };

      ws.onclose = () => {
        if (socket !== ws) {
          return;
        }

        socket = null;

        clearConnectionTimer();

        if (!stopped) {
          scheduleReconnect();
        }
      };
    }

    function handleOnline() {
      clearRetryTimer();

      attempts = 0;

      void connect();
    }

    function handleOffline() {
      clearRetryTimer();

      store().setConnectionStatus(
        "offline"
      );

      socket?.close();
    }

    window.addEventListener(
      "online",
      handleOnline
    );

    window.addEventListener(
      "offline",
      handleOffline
    );

    watchdog = setInterval(() => {
      if (
        socket?.readyState ===
          WebSocket.OPEN &&
        Date.now() - lastMessageAt >
          MESSAGE_TIMEOUT
      ) {
        console.warn(
          "[WS] Connection inactive"
        );

        socket.close(
          4000,
          "Message timeout"
        );
      }
    }, 5000);

    if (navigator.onLine) {
      void connect();
    } else {
      store().setConnectionStatus(
        "offline"
      );
    }

    return () => {
      stopped = true;

      clearRetryTimer();
      clearConnectionTimer();

      if (watchdog) {
        clearInterval(watchdog);
      }

      window.removeEventListener(
        "online",
        handleOnline
      );

      window.removeEventListener(
        "offline",
        handleOffline
      );

      if (socket) {
        socket.onclose = null;
        socket.close();
        socket = null;
      }
    };
  }, [matchId]);

  return {
    connected: status === "live",
    status,
  };
}
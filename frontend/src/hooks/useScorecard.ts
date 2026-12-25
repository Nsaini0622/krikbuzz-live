import { useEffect, useState, useCallback } from "react";
import { fetchScorecard } from "../services/scorecard.service";
import { useMatchStore } from "../stores/match.store";
import type { Scorecard } from "../types/scorecard";

export function useScorecard(matchId = "demo") {
  const [scorecard, setScorecard] =
    useState<Scorecard | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const retry = useCallback(() => {
    setRetryCount((value) => value + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    let active = true;
    let inFlight = false;
    let loadedSeq = -1;

    async function refresh(force = false) {
      if (!active || inFlight) return;

      const latestSeq =
        useMatchStore.getState().lastReceivedSeq;

      if (!force && latestSeq <= loadedSeq) return;

      inFlight = true;

      try {
        const data = await fetchScorecard(
          matchId,
          controller.signal
        );

        if (!active) return;

        loadedSeq = data.lastSeq;

        setScorecard((previous) => {
          if (
            previous &&
            previous.matchId === data.matchId &&
            previous.lastSeq > data.lastSeq
          ) {
            return previous;
          }

          return data;
        });

        setError(null);
      } catch (err) {
        if (!active || controller.signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load scorecard"
        );
      } finally {
        inFlight = false;

        if (active) setLoading(false);
      }
    }

    const initialRefresh = setTimeout(() => {
  setLoading(true);
  setError(null);

  void refresh(true);
}, 0);

    const timer = window.setInterval(() => {
      const state = useMatchStore.getState();

      if (state.connectionStatus === "live") {
        void refresh();
      }
    }, 1000);

    return () => {
      clearTimeout(initialRefresh);
      active = false;
      controller.abort();
      window.clearInterval(timer);
    };
  }, [matchId, retryCount]);

  return {
    scorecard,
    loading,
    error,
    retry,
  };
}
import {
  useEffect,
  useState,
  useCallback,
} from "react";

import { useAuthStore } from "../stores/auth.store";
import { useMatchStore } from "../stores/match.store";

import {
  fetchPredictionWindow,
  fetchPredictionHistory,
  fetchLeaderboard,
  createPrediction,
} from "../services/prediction.service";

import type {
  PredictionWindow,
  Prediction,
  PredictionInput,
  LeaderboardResponse,
} from "../types/prediction";

import { getErrorMessage } from "../utils/error";

export function usePredictions(
  matchId = "demo"
) {
  const userId = useAuthStore(
    (state) => state.user?.id
  );

  const token = useAuthStore(
    (state) => state.token
  );

  const connectionStatus = useMatchStore(
    (state) => state.connectionStatus
  );

  const [predictionWindow, setPredictionWindow] =
    useState<PredictionWindow | null>(null);

  const [historyState, setHistoryState] =
    useState<{
      owner?: string;
      items: Prediction[];
    }>({
      items: [],
    });

  const history =
    historyState.owner === userId
      ? historyState.items
      : [];

  const [leaderboard, setLeaderboard] =
    useState<LeaderboardResponse | null>(null);

  const [loading, setLoading] = useState(true);

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [submitError, setSubmitError] =
    useState<string | null>(null);

  const [revision, setRevision] = useState(0);

  const refresh = useCallback(() => {
    setRevision((value) => value + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    let active = true;
    let inFlight = false;
    let pending = false;
    let loadedSeq = -1;

    async function load(force = false) {
      if (!active) return;

      if (inFlight) {
        if (force) pending = true;
        return;
      }

      const currentSeq =
        useMatchStore.getState().lastReceivedSeq;

      if (!force && currentSeq <= loadedSeq) {
        return;
      }

      inFlight = true;

      try {
        const [nextWindow, nextLeaderboard] =
          await Promise.all([
            fetchPredictionWindow(
              matchId,
              controller.signal
            ),

            fetchLeaderboard(
              matchId,
              controller.signal
            ),
          ]);

        const nextHistory =
          userId && token
            ? await fetchPredictionHistory(
                matchId,
                controller.signal
              )
            : [];

        if (!active) return;

        setPredictionWindow(nextWindow);
        setLeaderboard(nextLeaderboard);

        setHistoryState({
          owner: userId,
          items: nextHistory,
        });

        loadedSeq = Math.min(
          nextWindow.lastSeq,
          nextLeaderboard.lastSeq,
          currentSeq
        );

        setError(null);
      } catch (err) {
        if (
          !active ||
          controller.signal.aborted
        ) {
          return;
        }

        setError(getErrorMessage(err));
      } finally {
        inFlight = false;

        if (active) {
          setLoading(false);

          if (pending) {
            pending = false;
            void load(true);
          }
        }
      }
    }

    function handleLeaderboardUpdate(
      event: Event
    ) {
      const custom = event as CustomEvent<{
        matchId: string;
      }>;

      if (custom.detail?.matchId === matchId) {
        void load(true);
      }
    }

    void load(true);

    const timer = window.setInterval(() => {
      if (
        useMatchStore.getState()
          .connectionStatus === "live"
      ) {
        void load();
      }
    }, 1500);

    window.addEventListener(
      "krikbuzz:leaderboard-updated",
      handleLeaderboardUpdate
    );

    return () => {
      active = false;
      controller.abort();

      window.clearInterval(timer);

      window.removeEventListener(
        "krikbuzz:leaderboard-updated",
        handleLeaderboardUpdate
      );
    };
  }, [
    matchId,
    userId,
    token,
    revision,
    connectionStatus,
  ]);

  async function submit(
    input: PredictionInput
  ): Promise<boolean> {
    if (submitting) return false;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const prediction = await createPrediction(
        matchId,
        input
      );

      if (
        useAuthStore.getState().user?.id === userId
      ) {
        setHistoryState((previous) => ({
          owner: userId,
          items: [
            prediction,
            ...previous.items.filter(
              (item) => item.id !== prediction.id
            ),
          ],
        }));
      }

      refresh();

      return true;
    } catch (err) {
      setSubmitError(getErrorMessage(err));

      refresh();

      return false;
    } finally {
      setSubmitting(false);
    }
  }

  return {
    predictionWindow,
    history,
    leaderboard,
    loading,
    submitting,
    error,
    submitError,
    submit,
    refresh,
  };
}
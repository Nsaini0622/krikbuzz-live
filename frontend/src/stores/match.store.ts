import { create } from "zustand";

import type {
  MatchSnapshot,
  BallEvent,
  ConnectionStatus,
} from "../types/match";

import {
  fetchMatch,
  fetchRecentBalls,
} from "../services/match.service";

import {
  checkSequence,
} from "../utils/sequence";

const MAX_VISIBLE_BALLS = 100;

interface MatchStore {
  match: MatchSnapshot | null;
  balls: BallEvent[];

  lastReceivedSeq: number;

  loading: boolean;
  error: string | null;

  initialized: boolean;

  connectionStatus: ConnectionStatus;

  loadMatch: (
    matchId?: string
  ) => Promise<void>;

  refreshSnapshot: (
    matchId?: string
  ) => Promise<void>;

  receiveBall: (
    ball: BallEvent
  ) => boolean;

  setConnectionStatus: (
    status: ConnectionStatus
  ) => void;

  reset: () => void;
}

function mergeBalls(
  existing: BallEvent[],
  incoming: BallEvent[]
): BallEvent[] {
  const map = new Map<
    number,
    BallEvent
  >();

  for (const ball of existing) {
    map.set(ball.seq, ball);
  }

  for (const ball of incoming) {
    map.set(ball.seq, ball);
  }

  return Array.from(map.values())
    .sort((a, b) => b.seq - a.seq)
    .slice(0, MAX_VISIBLE_BALLS);
}

export const useMatchStore =
  create<MatchStore>((set, get) => ({
    match: null,
    balls: [],

    lastReceivedSeq: 0,

    loading: true,
    error: null,

    initialized: false,

    connectionStatus: "connecting",

    loadMatch: async (
      matchId = "demo"
    ) => {
      set({
        loading: true,
        error: null,
      });

      try {
        const snapshot =
          await fetchMatch(matchId);

        const recentBalls =
          await fetchRecentBalls(matchId);

        // Bootstrap at the snapshot boundary.
        // Newer deliveries must come through WS.
        const history =
          recentBalls.filter(
            (ball) =>
              ball.seq <= snapshot.lastSeq
          );

        set((state) => {
          if (state.initialized) {
            return {
              match:
                !state.match ||
                snapshot.lastSeq >=
                  state.match.lastSeq
                  ? snapshot
                  : state.match,

              balls: mergeBalls(
                state.balls,
                history
              ),

              loading: false,
              error: null,
            };
          }

          return {
            match: snapshot,

            balls: mergeBalls(
              [],
              history
            ),

            lastReceivedSeq:
              snapshot.lastSeq,

            initialized: true,
            loading: false,
            error: null,
          };
        });
      } catch (error) {
        set({
          loading: false,
          error:
            error instanceof Error
              ? error.message
              : "Unable to load match",
        });

        throw error;
      }
    },

    refreshSnapshot: async (
      matchId = "demo"
    ) => {
      const snapshot =
        await fetchMatch(matchId);

      set((state) => {
        if (
          state.match &&
          snapshot.lastSeq <
            state.match.lastSeq
        ) {
          return {};
        }

        return {
          match: snapshot,
          error: null,
        };
      });
    },

    receiveBall: (ball) => {
      const state = get();

      const result = checkSequence(
        state.lastReceivedSeq,
        ball.seq
      );

      if (result === "duplicate") {
        return true;
      }

      if (result !== "next") {
        return false;
      }

      set((current) => {
        let nextMatch = current.match;

        // Live messages contain the complete
        // match snapshot.
        if (
          ball.match &&
          (!nextMatch ||
            ball.seq >= nextMatch.lastSeq)
        ) {
          nextMatch = ball.match;
        } else if (
          nextMatch &&
          ball.seq > nextMatch.lastSeq &&
          ball.cycle ===
            nextMatch.currentCycle &&
          ball.innings ===
            nextMatch.innings
        ) {
          // Replay events contain historical
          // score fields, not a full snapshot.
          const remaining =
            120 - ball.legalBallsAfter;

          const required =
            nextMatch.target === null
              ? null
              : Math.max(
                  0,
                  nextMatch.target -
                    ball.scoreAfter
                );

          nextMatch = {
            ...nextMatch,

            lastSeq: ball.seq,
            runs: ball.scoreAfter,
            wickets: ball.wicketsAfter,
            legalBalls:
              ball.legalBallsAfter,

            overs: ball.overs,
            runRate: ball.runRate,

            freeHit: ball.freeHitAfter,

            requiredRunRate:
              required === null ||
              remaining <= 0
                ? null
                : Number(
                    (
                      (required * 6) /
                      remaining
                    ).toFixed(2)
                  ),

            inningsCompleted:
              ball.wicketsAfter >= 10 ||
              ball.legalBallsAfter >= 120 ||
              required === 0,
          };
        }

        return {
          match: nextMatch,

          balls: mergeBalls(
            current.balls,
            [ball]
          ),

          lastReceivedSeq: ball.seq,
        };
      });

      return true;
    },

    setConnectionStatus: (status) => {
      set({
        connectionStatus: status,
      });
    },

    reset: () => {
      set({
        match: null,
        balls: [],

        lastReceivedSeq: 0,

        initialized: false,
        loading: true,
        error: null,

        connectionStatus:
          "connecting",
      });
    },
  }));
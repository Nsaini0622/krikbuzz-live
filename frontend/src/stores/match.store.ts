import { create } from "zustand";

import type {
  MatchSnapshot,
  BallEvent,
} from "../types/match";

import {
  fetchMatch,
  fetchRecentBalls,
} from "../services/match.service";

interface MatchStore {
  match: MatchSnapshot | null;
  balls: BallEvent[];

  loading: boolean;
  error: string | null;

  loadMatch: () => Promise<void>;
  receiveBall: (ball: BallEvent) => void;
}

function mergeBalls(
  first: BallEvent[],
  second: BallEvent[]
): BallEvent[] {
  const unique = new Map<number, BallEvent>();

  for (const ball of [...first, ...second]) {
    unique.set(ball.seq, ball);
  }

  return [...unique.values()]
    .sort((a, b) => b.seq - a.seq)
    .slice(0, 50);
}

export const useMatchStore = create<MatchStore>(
  (set) => ({
    match: null,
    balls: [],

    loading: true,
    error: null,

    loadMatch: async () => {
      set({ loading: true, error: null });

      try {
        const [match, balls] = await Promise.all([
          fetchMatch(),
          fetchRecentBalls(),
        ]);

        set((state) => ({
          match:
            state.match &&
            state.match.lastSeq > match.lastSeq
              ? state.match
              : match,

          balls: mergeBalls(
            balls,
            state.balls
          ),

          loading: false,
        }));
      } catch {
        set({
          loading: false,
          error: "Unable to load the live match.",
        });
      }
    },

    receiveBall: (ball) => {
      set((state) => {
        const isNewer =
          !state.match ||
          ball.seq > state.match.lastSeq;

        return {
          match:
            isNewer && ball.match
              ? ball.match
              : state.match,

          balls: mergeBalls(
            state.balls,
            [ball]
          ),
        };
      });
    },
  })
);
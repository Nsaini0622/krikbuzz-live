import {
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import Navbar from "../components/layout/Navbar";

import ConnectionStatus from
  "../components/ui/ConnectionStatus";

import LiveScoreboard from
  "../components/scoreboard/LiveScoreboard";

import RecentBalls from
  "../components/scoreboard/RecentBalls";

import BallFeed from
  "../components/commentary/BallFeed";

import {
  useMatchStore,
} from "../stores/match.store";

import {
  useLiveMatch,
} from "../hooks/useLiveMatch";

export default function HomePage() {
  const { connected, status } =
  useLiveMatch("demo");

const lastSeq = useMatchStore(
  (state) => state.lastReceivedSeq
);

  const match = useMatchStore(
    (state) => state.match
  );

  const balls = useMatchStore(
    (state) => state.balls
  );

  const loading = useMatchStore(
    (state) => state.loading
  );

  const error = useMatchStore(
    (state) => state.error
  );

  const loadMatch = useMatchStore(
    (state) => state.loadMatch
  );

  const currentBalls = balls.filter(
    (ball) =>
      ball.cycle === match?.currentCycle &&
      ball.innings === match?.innings
  );

  return (
    <div className="min-h-screen bg-[#090e14]
      text-slate-100"
    >
      <Navbar />

      <main className="mx-auto max-w-7xl
        px-4 py-6 sm:px-6 lg:px-8"
      >
        <div className="mb-6">
          <p className="text-xs font-semibold
            uppercase tracking-widest
            text-emerald-400"
          >
            Match centre
          </p>

          <h1 className="mt-2 text-2xl
            font-bold sm:text-3xl"
          >
            Live Cricket
          </h1>

          <p className="mt-2 text-sm
            text-slate-400"
          >
            Real-time simulated T20 match
          </p>
        </div>

        {loading && !match && (
          <div
            role="status"
            className="flex items-center
            justify-center gap-3 py-20"
          >
            <LoaderCircle
              className="animate-spin
              text-emerald-400"
            />

            Loading match...
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border
            border-red-900 bg-red-950/30 p-5"
          >
            <p className="text-red-300">
              {error}
            </p>

            <button
              onClick={() => void loadMatch()}
              className="mt-4 flex items-center
              gap-2 rounded-lg bg-slate-800
              px-4 py-2 text-sm"
            >
              <RefreshCw size={16} />
              Try again
            </button>
          </div>
        )}

        {match && (
          <div className="grid gap-5
            lg:grid-cols-[1fr_1fr]"
          >

            <ConnectionStatus
  status={status}
  lastSeq={lastSeq}
            />
            
            
            <div className="space-y-5">
              <LiveScoreboard
                match={match}
                connected={connected}
              />

              <RecentBalls
                balls={currentBalls}
              />
            </div>

            <BallFeed balls={balls} />
          </div>
        )}
      </main>
    </div>
  );
}
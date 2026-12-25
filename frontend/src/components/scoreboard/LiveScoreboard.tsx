import {
  Radio,
  Trophy,
  Activity,
} from "lucide-react";

import { motion } from "framer-motion";

import type {
  MatchSnapshot,
} from "../../types/match";

interface Props {
  match: MatchSnapshot;
  connected: boolean;
}

export default function LiveScoreboard({
  match,
  connected,
}: Props) {
  const ballsLeft = Math.max(
    0,
    120 - match.legalBalls
  );

  const progress = Math.min(
    100,
    (match.legalBalls / 120) * 100
  );

  const runsRequired =
    match.target === null
      ? null
      : Math.max(0, match.target - match.runs);

  return (
    <section
      aria-label="Live cricket scoreboard"
      className="rounded-2xl border border-slate-800
      bg-slate-900 p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-center
        justify-between gap-3"
      >
        <span
          className={`flex items-center gap-2
          text-xs font-semibold ${
            connected
              ? "text-emerald-400"
              : "text-amber-400"
          }`}
        >
          <Radio size={16} />

          {connected
            ? "LIVE"
            : "RECONNECTING"}
        </span>

        <span className="text-xs text-slate-400">
          T20 · Match #{match.currentCycle}
        </span>
      </div>

      <h1 className="mt-5 text-lg font-semibold
        text-slate-200"
      >
        {match.name}
      </h1>

      <div className="mt-5 flex flex-wrap
        items-center justify-between gap-4"
      >
        <div>
          <p className="text-2xl font-bold">
            {match.battingTeam === "India"
              ? "🇮🇳 IND"
              : "🇦🇺 AUS"}
          </p>

          <p className="mt-1 text-sm text-slate-400">
            {match.battingTeam} batting
          </p>
        </div>

        <div className="text-right">
          <motion.p
            key={`${match.currentCycle}-${match.innings}-${match.runs}-${match.wickets}`}
            initial={{ opacity: 0.6, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-4xl font-bold
            tabular-nums sm:text-5xl"
          >
            {match.runs}/{match.wickets}
          </motion.p>

          <p className="mt-2 text-sm text-slate-400">
            {match.overs} / 20 overs
          </p>
        </div>
      </div>

      <div
        role="progressbar"
        aria-label="Innings progress"
        aria-valuenow={match.legalBalls}
        aria-valuemin={0}
        aria-valuemax={120}
        className="mt-6 h-2 overflow-hidden
        rounded-full bg-slate-800"
      >
        <motion.div
          animate={{ width: `${progress}%` }}
          className="h-full rounded-full
          bg-emerald-500"
        />
      </div>

      <div className="mt-6 grid grid-cols-3
        gap-3 border-t border-slate-800 pt-5"
      >
        <div>
          <p className="text-xs text-slate-400">
            Current RR
          </p>

          <p className="mt-1 text-xl font-semibold">
            {match.runRate.toFixed(2)}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-400">
            Balls left
          </p>

          <p className="mt-1 text-xl font-semibold">
            {ballsLeft}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-400">
            Innings
          </p>

          <p className="mt-1 text-xl font-semibold">
            {match.innings === 1 ? "1st" : "2nd"}
          </p>
        </div>
      </div>

      {match.target !== null && (
        <div className="mt-5 rounded-xl
          bg-emerald-500/10 p-4"
        >
          <p className="font-semibold
            text-emerald-300"
          >
            Target: {match.target}
          </p>

          <p className="mt-2 text-sm
            text-slate-300"
          >
            {runsRequired === 0
              ? "Target achieved"
              : `${runsRequired} runs required from ${ballsLeft} balls`}
          </p>

          <p className="mt-1 text-sm
            text-slate-400"
          >
            Required RR:{" "}
            {match.requiredRunRate?.toFixed(2)
              ?? "—"}
          </p>
        </div>
      )}

      {match.freeHit && !match.inningsCompleted && (
        <div className="mt-4 flex items-center
          gap-2 rounded-lg bg-amber-500/10
          p-3 text-sm text-amber-300"
        >
          <Activity size={16} />
          FREE HIT — next legal delivery
        </div>
      )}

      {match.inningsCompleted && (
        <p className="mt-4 text-sm text-slate-300">
          Innings completed. Preparing next innings
          or match cycle.
        </p>
      )}

      {match.lastResult && (
        <div className="mt-5 flex items-center
          gap-2 border-t border-slate-800
          pt-4 text-sm text-slate-300"
        >
          <Trophy
            size={18}
            className="shrink-0 text-amber-400"
          />

          Latest completed match: {match.lastResult}
        </div>
      )}
    </section>
  );
}
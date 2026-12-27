import { motion } from "framer-motion";

import type {
  BallEvent,
} from "../../types/match";

export default function BallFeed({
  balls,
}: {
  balls: BallEvent[];
}) {
  return (
    <section className="rounded-2xl border
      border-slate-800 bg-slate-900 p-5"
    >
      <div className="flex items-center
        justify-between"
      >
        <h2 className="font-semibold">
          Ball-by-ball commentary
        </h2>

        <span className="text-xs text-slate-400">
          Latest first
        </span>
      </div>

      {balls.length === 0 && (
        <p className="mt-5 text-sm text-slate-400">
          Commentary will appear when the match starts.
        </p>
      )}

      <div className="mt-4 max-h-[550px]
        space-y-3 overflow-y-auto"
      >
        {balls.map((ball) => (
          <motion.article
            key={ball.seq}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="rounded-xl border
            border-slate-800 bg-slate-950/50 p-4"
          >
            <div className="flex items-center
              justify-between gap-2"
            >
              <span className="text-xs
                text-slate-400"
              >
                #{ball.seq} · M{ball.cycle}
                {" · "}I{ball.innings}
                {" · "}Over {ball.over}
                {" · "}Ball {ball.ballInOver}
              </span>

              <span
                className={`text-xs font-semibold ${
                  ball.isWicket
                    ? "text-red-400"
                    : "text-emerald-400"
                }`}
              >
                {ball.isWicket
                  ? "WICKET"
                  : `+${ball.totalRuns}`}
              </span>
            </div>

            <p className="mt-2 text-sm font-medium">
              {ball.bowler} to {ball.batter}
            </p>

            <p className="mt-1 text-sm
              text-slate-300"
            >
              {ball.commentary ??
                `${ball.totalRuns} run(s)`}
            </p>

            <p className="mt-2 text-xs
              text-slate-500"
            >
              Score: {ball.scoreAfter}/
              {ball.wicketsAfter}
              {" · "}{ball.overs} overs
            </p>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
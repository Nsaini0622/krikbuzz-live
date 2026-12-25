import type {
  BallEvent,
} from "../../types/match";

function getBallLabel(ball: BallEvent) {
  if (ball.isWicket) return "W";

  switch (ball.extraType) {
    case "WIDE":
      return "Wd";

    case "NO_BALL":
      return "Nb";

    case "BYE":
      return `${ball.extraRuns}B`;

    case "LEG_BYE":
      return `${ball.extraRuns}Lb`;

    default:
      return String(ball.totalRuns);
  }
}

function getBallColor(ball: BallEvent) {
  if (ball.isWicket) {
    return "bg-red-600 text-white";
  }

  if (ball.extraType !== "NONE") {
    return "bg-amber-500/20 text-amber-300";
  }

  if (ball.batterRuns === 6) {
    return "bg-violet-600 text-white";
  }

  if (ball.batterRuns === 4) {
    return "bg-emerald-600 text-white";
  }

  return "bg-slate-800 text-slate-200";
}

export default function RecentBalls({
  balls,
}: {
  balls: BallEvent[];
}) {
  const recent = balls.slice(0, 12).reverse();

  return (
    <section className="rounded-2xl border
      border-slate-800 bg-slate-900 p-5"
    >
      <h2 className="font-semibold">
        Recent deliveries
      </h2>

      {recent.length === 0 ? (
        <p className="mt-4 text-sm text-slate-400">
          Waiting for the first delivery...
        </p>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          {recent.map((ball) => (
            <span
              key={ball.seq}
              title={ball.commentary ?? undefined}
              aria-label={
                `Delivery ${ball.seq}: ` +
                getBallLabel(ball)
              }
              className={`flex h-9 min-w-9
              items-center justify-center
              rounded-full px-2 text-xs
              font-bold ${getBallColor(ball)}`}
            >
              {getBallLabel(ball)}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
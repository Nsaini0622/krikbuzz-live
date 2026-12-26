import { useState } from "react";
import { Sparkles } from "lucide-react";
import type { BallEvent } from "../../types/match";

interface Props {
  balls: BallEvent[];
}

function getBallLabel(ball: BallEvent): string {
  if (ball.isWicket) return "W";
  if (ball.extraType === "WIDE") return "Wd";
  if (ball.extraType === "NO_BALL") return "Nb";

  if (ball.extraType === "BYE") {
    return `${ball.extraRuns}B`;
  }

  if (ball.extraType === "LEG_BYE") {
    return `${ball.extraRuns}Lb`;
  }

  return String(ball.totalRuns);
}

type Filter = "all" | "wickets" | "boundaries";

export default function CommentaryFeed({
  balls,
}: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const [limit, setLimit] = useState(20);

  const filters: {
    label: string;
    value: Filter;
  }[] = [
    { label: "All balls", value: "all" },
    { label: "Wickets", value: "wickets" },
    { label: "Boundaries", value: "boundaries" },
  ];

  const filtered = [...balls]
    .sort((a, b) => b.seq - a.seq)
    .filter((ball) => {
      if (filter === "wickets") {
        return ball.isWicket;
      }

      if (filter === "boundaries") {
        return (
          ball.batterRuns === 4 ||
          ball.batterRuns === 6
        );
      }

      return true;
    });

  return (
    <section className="kb-stack">
      <div className="kb-row kb-between kb-wrap">
        <h2 className="kb-heading">
          Ball-by-ball commentary
        </h2>

        <span className="kb-status kb-primary">
          Latest first
        </span>
      </div>

      <div
        className="kb-tabs"
        role="group"
        aria-label="Filter commentary"
      >
        {filters.map((item) => (
          <button
            key={item.value}
            className="kb-tab"
            aria-pressed={filter === item.value}
            onClick={() => {
              setFilter(item.value);
              setLimit(20);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="kb-empty">
          No matching deliveries yet.
        </div>
      )}

      <div>
        {filtered.slice(0, limit).map((ball) => {
          const label = getBallLabel(ball);

          return (
            <article
              className="kb-commentary"
              key={ball.seq}
            >
              <div>
                <span
                  className="kb-ball"
                  data-result={label}
                >
                  {label}
                </span>

                <div className="kb-small kb-muted">
                  {ball.over - 1}.{ball.ballInOver}
                </div>
              </div>

              <div>
                <div className="kb-small kb-muted">
                  Cycle {ball.cycle}
                  {" · "}
                  Innings {ball.innings}
                  {" · "}
                  #{ball.seq}
                </div>

                <strong>
                  {ball.bowler} to {ball.batter}
                </strong>

                <p
                  className={
                    ball.isWicket ? "kb-danger" : ""
                  }
                >
                  {ball.commentary ??
                    (
                      ball.isWicket
                        ? "Wicket!"
                        : `${ball.totalRuns} run(s)`
                    )}
                </p>

                {/* Phase 8 - AI Commentary Label */}
                {ball.commentarySource === "ai" && (
                  <span className="kb-ai-source">
                    <Sparkles size={14} />
                    AI Commentary
                  </span>
                )}

                <div className="kb-small kb-muted">
                  Score: {ball.scoreAfter}/
                  {ball.wicketsAfter}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {filtered.length > limit && (
        <button
          className="kb-button"
          onClick={() =>
            setLimit((value) => value + 20)
          }
        >
          Load more commentary
        </button>
      )}
    </section>
  );
}
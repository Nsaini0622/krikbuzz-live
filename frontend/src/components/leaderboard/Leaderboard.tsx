import { Trophy, Medal } from "lucide-react";

import { useAuthStore } from "../../stores/auth.store";

import type {
  LeaderboardResponse,
} from "../../types/prediction";

interface Props {
  data: LeaderboardResponse | null;
  loading: boolean;
}

export default function Leaderboard({
  data,
  loading,
}: Props) {
  const userId = useAuthStore(
    (state) => state.user?.id
  );

  const entries = data?.leaderboard ?? [];

  const myEntry = entries.find(
    (entry) => entry.userId === userId
  );

  return (
    <section className="kb-card kb-stack">
      <div className="kb-row kb-between kb-wrap">
        <div className="kb-row">
          <Trophy
            className="kb-trophy"
            aria-hidden="true"
          />

          <h2 className="kb-heading">
            Live leaderboard
          </h2>
        </div>

        <span className="kb-status">
          {data?.totalFans ?? 0} ranked fans
        </span>
      </div>

      <p className="kb-small kb-muted">
        All demo cycles · Ranked by prediction points
      </p>

      {myEntry && (
        <div className="kb-stat kb-row kb-between">
          <div>
            <div className="kb-small kb-muted">
              Your rank
            </div>

            <strong className="kb-stat-value">
              #{myEntry.rank}
            </strong>
          </div>

          <div>
            <div className="kb-small kb-muted">
              Total points
            </div>

            <strong className="kb-stat-value kb-primary">
              {myEntry.points}
            </strong>
          </div>
        </div>
      )}

      {loading && !data ? (
        <div className="kb-stack" role="status">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="kb-skeleton"
              style={{ height: 55 }}
            />
          ))}

          <span className="kb-small kb-muted">
            Loading rankings...
          </span>
        </div>
      ) : entries.length === 0 ? (
        <div className="kb-empty">
          Rankings will appear after
          the first prediction is scored.
        </div>
      ) : (
        <div className="kb-leaderboard-list">
          {entries.map((entry) => (
            <article
              key={entry.userId}
              className={`kb-leaderboard-row ${
                entry.userId === userId
                  ? "kb-leaderboard-me"
                  : ""
              }`}
            >
              <div className="kb-rank">
                {entry.rank <= 3 ? (
                  <Medal
                    size={19}
                    className={`kb-medal-${entry.rank}`}
                    aria-label={`Rank ${entry.rank}`}
                  />
                ) : (
                  `#${entry.rank}`
                )}
              </div>

              <div
                className="kb-avatar"
                aria-hidden="true"
              >
                {entry.name.charAt(0).toUpperCase()}
              </div>

              <div className="kb-leaderboard-name">
                <strong>
                  {entry.name}
                  {entry.userId === userId
                    ? " (You)"
                    : ""}
                </strong>

                <div className="kb-small kb-muted">
                  {entry.predictions} predictions
                  {" · "}
                  {entry.accuracy}% exact
                </div>
              </div>

              <div className="kb-leaderboard-points">
                <strong>{entry.points}</strong>

                <div className="kb-small kb-muted">
                  pts
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
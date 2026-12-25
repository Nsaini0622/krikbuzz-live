import { useState } from "react";
import { History } from "lucide-react";
import { Link } from "react-router-dom";

import { useAuthStore } from "../../stores/auth.store";

import type {
  Prediction,
} from "../../types/prediction";

interface Props {
  predictions: Prediction[];
}

export default function PredictionHistory({
  predictions,
}: Props) {
  const user = useAuthStore(
    (state) => state.user
  );

  const [limit, setLimit] = useState(5);

  const scored = predictions.filter(
    (item) => item.status === "SCORED"
  );

  const points = scored.reduce(
    (sum, item) => sum + item.points,
    0
  );

  const exact = scored.filter(
    (item) => item.points === 10
  ).length;

  const accuracy =
    scored.length > 0
      ? (
          exact / scored.length * 100
        ).toFixed(1)
      : "0.0";

  return (
    <section className="kb-card kb-stack">
      <div className="kb-row">
        <History
          className="kb-primary"
          aria-hidden="true"
        />

        <h2 className="kb-heading">
          My predictions
        </h2>
      </div>

      {!user ? (
        <div className="kb-empty">
          <Link to="/login" className="kb-primary">
            Login
          </Link>
          {" "}to view your prediction history.
        </div>
      ) : (
        <>
          <div className="kb-prediction-rewards">
            <div className="kb-stat">
              <div className="kb-small kb-muted">
                Recent points
              </div>

              <div className="kb-stat-value">
                {points}
              </div>
            </div>

            <div className="kb-stat">
              <div className="kb-small kb-muted">
                Scored
              </div>

              <div className="kb-stat-value">
                {scored.length}
              </div>
            </div>

            <div className="kb-stat">
              <div className="kb-small kb-muted">
                Accuracy
              </div>

              <div className="kb-stat-value">
                {accuracy}%
              </div>
            </div>
          </div>

          {predictions.length === 0 && (
            <div className="kb-empty">
              No predictions yet.
              Submit your first prediction!
            </div>
          )}

          {predictions
            .slice(0, limit)
            .map((prediction) => (
              <article
                key={prediction.id}
                className="kb-history-item"
              >
                <div className="kb-row kb-between kb-wrap">
                  <div>
                    <strong>
                      Over {prediction.over}
                    </strong>

                    <div className="kb-small kb-muted">
                      Cycle {prediction.cycle}
                      {" · "}
                      Innings {prediction.innings}
                    </div>
                  </div>

                  <span
                    className="kb-prediction-status"
                    data-status={prediction.status}
                  >
                    {prediction.status}
                  </span>
                </div>

                <div className="kb-row kb-between kb-wrap">
                  <div className="kb-small">
                    Predicted:{" "}
                    <strong>
                      {prediction.bucket}
                    </strong>
                  </div>

                  <div className="kb-small">
                    Actual:{" "}
                    <strong>
                      {prediction.actualRuns ?? "—"}
                    </strong>
                  </div>

                  <strong className="kb-primary">
                    {prediction.status === "SCORED"
                      ? `+${prediction.points} pts`
                      : "—"}
                  </strong>
                </div>
              </article>
            ))}

          {predictions.length > limit && (
            <button
              className="kb-button"
              onClick={() =>
                setLimit((value) => value + 5)
              }
            >
              Load more
            </button>
          )}

          <p className="kb-small kb-muted">
            Showing up to your latest 100 predictions.
          </p>
        </>
      )}
    </section>
  );
}
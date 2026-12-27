import type { OverStats } from "../../types/scorecard";

interface Props {
  overs: OverStats[];
}

export default function RecentOvers({
  overs,
}: Props) {
  return (
    <section aria-label="Recent overs">
      <h2 className="kb-heading">Recent overs</h2>

      {overs.length === 0 && (
        <div className="kb-empty">
          Waiting for the first over.
        </div>
      )}

      {overs.map((over) => (
        <div className="kb-over" key={over.over}>
          <div className="kb-row kb-between">
            <div>
              <strong>Over {over.over}</strong>

              <div className="kb-small kb-muted">
                {over.bowler}
              </div>
            </div>

            <div>
              <strong>{over.runs} runs</strong>

              <div className="kb-small kb-muted">
                {over.wickets} wickets
              </div>
            </div>
          </div>

          <div className="kb-deliveries">
            {over.deliveries.map((ball) => (
              <span
                key={ball.seq}
                className="kb-ball"
                data-result={ball.label}
                aria-label={
                  ball.isWicket
                    ? "Wicket"
                    : `Delivery ${ball.label}`
                }
              >
                {ball.label}
              </span>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
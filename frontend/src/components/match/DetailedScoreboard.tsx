import type { MatchSnapshot } from "../../types/match";
import type { Scorecard } from "../../types/scorecard";

interface Props {
  match: MatchSnapshot;
  scorecard: Scorecard | null;
}

function teamFlag(team: string) {
  if (team === "India") return "🇮🇳";
  if (team === "Australia") return "🇦🇺";
  return "🏏";
}

export default function DetailedScoreboard({
  match,
  scorecard,
}: Props) {
  const ballsLeft = Math.max(0, 120 - match.legalBalls);

  const runsRequired =
    match.target === null
      ? null
      : Math.max(0, match.target - match.runs);

  const currentInnings =
    scorecard?.cycle === match.currentCycle
      ? scorecard.innings.find(
          (item) => item.number === match.innings
        )
      : undefined;

  const otherInnings =
    scorecard?.cycle === match.currentCycle
      ? scorecard.innings.find(
          (item) => item.number !== match.innings
        )
      : undefined;

  const currentBatters =
    currentInnings?.batting.filter(
      (player) =>
        player.isStriker || player.isNonStriker
    ) ?? [];

  const stats = [
    {
      label: "Current run rate",
      value: match.runRate.toFixed(2),
    },
    {
      label: "Balls remaining",
      value: ballsLeft,
    },
    {
      label: "Innings",
      value: match.innings,
    },
    {
      label: "Required rate",
      value: match.requiredRunRate?.toFixed(2) ?? "—",
    },
  ];

  return (
    <section className="kb-card kb-stack">
      <div className="kb-row kb-between kb-wrap">
        <div className="kb-team">
          <span className="kb-team-flag" aria-hidden="true">
            {teamFlag(match.battingTeam)}
          </span>

          <div>
            <div className="kb-row">
              <strong>{match.battingTeam}</strong>

              <span className="kb-small kb-primary">
                {match.inningsCompleted
                  ? "Completed"
                  : "Batting"}
              </span>
            </div>

            <div className="kb-score">
              {match.runs}/{match.wickets}
            </div>

            <div className="kb-muted">
              {match.overs} / 20 overs
            </div>
          </div>
        </div>

        <div>
          <span className="kb-team-flag" aria-hidden="true">
            {teamFlag(match.bowlingTeam)}
          </span>

          <div>
            <strong>{match.bowlingTeam}</strong>
          </div>

          <div className="kb-small kb-muted">
            {otherInnings
              ? `${otherInnings.runs}/${otherInnings.wickets} (${otherInnings.overs})`
              : "Yet to bat"}
          </div>
        </div>
      </div>

      <div
        className="kb-progress"
        role="progressbar"
        aria-label="Innings progress"
        aria-valuemin={0}
        aria-valuemax={120}
        aria-valuenow={match.legalBalls}
      >
        <div
          className="kb-progress-fill"
          style={{
            width: `${Math.min(
              100,
              (match.legalBalls / 120) * 100
            )}%`,
          }}
        />
      </div>

      {runsRequired !== null && (
        <div className="kb-stat">
          <strong className="kb-primary">
            {runsRequired === 0
              ? "Target achieved"
              : match.inningsCompleted
                ? "Chase completed"
                : `${match.battingTeam} need ${runsRequired} runs from ${ballsLeft} balls`}
          </strong>

          <div className="kb-small kb-muted">
            Target: {match.target}
          </div>
        </div>
      )}

      {match.freeHit && (
        <div className="kb-status kb-primary">
          Free hit on next delivery
        </div>
      )}

      <div className="kb-stat-grid">
        {stats.map((stat) => (
          <div className="kb-stat" key={stat.label}>
            <div className="kb-small kb-muted">
              {stat.label}
            </div>

            <div className="kb-stat-value">
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {currentBatters.length > 0 && (
<div
  className="kb-table-wrap"
  tabIndex={0}
  role="region"
  aria-label="Scrollable table"
        >
          <table className="kb-table">
            <caption className="kb-heading">
              Current batters
            </caption>

            <thead>
              <tr>
                <th scope="col">Batter</th>
                <th scope="col">R</th>
                <th scope="col">B</th>
                <th scope="col">4s</th>
                <th scope="col">6s</th>
                <th scope="col">SR</th>
              </tr>
            </thead>

            <tbody>
              {currentBatters.map((player) => (
                <tr key={player.id}>
                  <td>
                    {player.name}

                    {player.isStriker && (
                      <span
                        className="kb-primary"
                        aria-label="On strike"
                      >
                        {" *"}
                      </span>
                    )}
                  </td>

                  <td>{player.runs}</td>
                  <td>{player.balls}</td>
                  <td>{player.fours}</td>
                  <td>{player.sixes}</td>
                  <td>{player.strikeRate.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {match.lastResult && (
        <div className="kb-stat">
          <div className="kb-small kb-muted">
            Latest completed match result
          </div>

          <strong>{match.lastResult}</strong>
        </div>
      )}
    </section>
  );
}